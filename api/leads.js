import { isAdminRequest } from "./_admin.js";
import { Redis } from "@upstash/redis";
import { BLOCKED_KEY, isAdminAuthorized } from "./_shared.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Never cached: a stale list is the one thing this endpoint must not return.
  res.setHeader("Cache-Control", "no-store");

  if (!(await isAdminRequest(req))) {
    return res.status(401).json({ error: "Non autorisé." });
  }

  const limit = Math.min(Math.max(Number(req.query?.limit) || 200, 1), 1000);

  // Every email the site knows that has no paid access today, for a follow-up
  // mailing: the leads (free prompt, the welcome wheel, an email left at a
  // payment), the onboarding accounts and the Studio's users. "Paid" is read
  // from the stored records only (access:, prompts:, teamof:) — fast, and the
  // same records the webhooks write. GET ?export=prospects[&format=csv]
  if (req.query?.export === "prospects") {
    try {
      return await exportProspects(req, res);
    } catch (error) {
      console.error("Prospect export failed:", error);
      return res.status(500).json({ error: "Export impossible." });
    }
  }

  try {
    const redis = Redis.fromEnv();

    const total = await redis.zcard("leads");
    // Newest first, with the capture timestamp the sorted set already carries —
    // so a lead still shows a date even if its detail record went missing.
    const entries = await redis.zrange("leads", 0, limit - 1, { rev: true, withScores: true });

    const emails = [];
    const scores = new Map();
    for (let i = 0; i < entries.length; i += 2) {
      const email = String(entries[i]);
      emails.push(email);
      scores.set(email, Number(entries[i + 1]));
    }

    const records = emails.length ? await redis.mget(...emails.map((email) => `lead:${email}`)) : [];

    const leads = emails.map((email, i) => {
      const record = records[i] || {};
      const score = scores.get(email);
      return {
        email,
        registeredAt: record.registeredAt || (Number.isFinite(score) ? new Date(score).toISOString() : null),
        source: record.source || null,
        prompt: record.prompt || null,
        ref: record.ref || null,
        lastAttempt: record.lastAttempt || null,
        wheelOff: record.wheelOff || null,
      };
    });

    return res.json({ total, leads });
  } catch (error) {
    console.error("Lead listing failed:", error);
    return res.status(500).json({ error: "Lecture impossible." });
  }
}

const parseJson = (v) => { if (v && typeof v === "object") return v; try { return JSON.parse(v); } catch { return null; } };
const csvCell = (v) => { const x = String(v ?? ""); return /[",;\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };

async function exportProspects(req, res) {
  const redis = Redis.fromEnv();
  const zsetWithDates = async (key) => {
    const flat = await redis.zrange(key, 0, -1, { withScores: true });
    const out = new Map();
    for (let i = 0; i < flat.length; i += 2) out.set(String(flat[i]).trim().toLowerCase(), Number(flat[i + 1]));
    return out;
  };
  const [leads, accounts, studio, blockedSet] = await Promise.all([zsetWithDates("leads"), zsetWithDates("ob:accounts"), zsetWithDates("saas:users"), zsetWithDates(BLOCKED_KEY)]);
  const emails = [...new Set([...leads.keys(), ...accounts.keys(), ...studio.keys()])].filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));

  const rows = [];
  for (let i = 0; i < emails.length; i += 100) {
    const batch = emails.slice(i, i + 100);
    const [access, owned, team, leadRecs, accRecs] = await Promise.all([
      redis.mget(...batch.map((e) => `access:${e}`)),
      redis.mget(...batch.map((e) => `prompts:${e}`)),
      redis.mget(...batch.map((e) => `teamof:${e}`)),
      redis.mget(...batch.map((e) => `lead:${e}`)),
      redis.mget(...batch.map((e) => `ob:account:${e}`)),
    ]);
    batch.forEach((email, k) => {
      const record = parseJson(access[k]);
      const expired = record?.accessUntil && Date.now() > Date.parse(record.accessUntil);
      const ownsPrompts = Array.isArray(parseJson(owned[k])) && parseJson(owned[k]).length > 0;
      const paidNow = (record && !expired) || ownsPrompts || Boolean(team[k]);
      if (paidNow) return;
      const lead = parseJson(leadRecs[k]) || {};
      const acc = parseJson(accRecs[k]) || {};
      const sources = [];
      if (leads.has(email)) sources.push(lead.source === "discount" ? "roue" : lead.source === "checkout" ? "paiement non abouti" : lead.source === "x-drop" ? `drop X (${lead.drop || "?"})` : "prompt gratuit");
      if (accounts.has(email)) sources.push("questionnaire");
      if (studio.has(email)) sources.push("studio");
      const firstSeen = Math.min(...[leads.get(email), accounts.get(email), studio.get(email)].filter((x) => Number.isFinite(x)));
      rows.push({
        email,
        name: acc.name || "",
        status: blockedSet.has(email) ? "bloqué" : record ? "ancien client (accès terminé)" : "jamais payé",
        sources: sources.join(" + "),
        firstSeen: Number.isFinite(firstSeen) ? new Date(firstSeen).toISOString().slice(0, 10) : "",
        // The wheel says the email is also for "a few offers"; nothing else asked.
        offersConsent: lead.offersConsent === true ? `oui (${lead.source === "x-drop" ? "drop X" : "case cochée"}, ${String(lead.consentAt || "").slice(0, 10)})` : lead.source === "discount" ? "oui (roue)" : lead.source === "x-drop" ? "non (case non cochée)" : "non demandé",
        wheel: lead.wheelOff ? `-${lead.wheelOff} €` : "",
        lastAttempt: lead.lastAttempt ? `${lead.lastAttempt.status === "failed" ? "refusé" : "abandonné"} ${lead.lastAttempt.plan} ${lead.lastAttempt.amount} € le ${String(lead.lastAttempt.at || "").slice(0, 10)}` : "",
      });
    });
  }
  rows.sort((a, b) => (b.firstSeen || "").localeCompare(a.firstSeen || ""));
  rows.forEach((r) => { if (r.status === "bloqué") r.excluded = true; });
  const kept = rows.filter((r) => !r.excluded);
  if (req.query?.format === "csv") {
    const head = ["email", "prenom", "statut", "source", "premiere_visite", "consentement_offres", "gain_roue", "dernier_paiement"];
    const body = kept.map((r) => [r.email, r.name, r.status, r.sources, r.firstSeen, r.offersConsent, r.wheel, r.lastAttempt].map(csvCell).join(","));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="movento-emails-sans-acces-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send("\ufeff" + [head.join(","), ...body].join("\n"));
  }
  return res.json({ total: kept.length, known: emails.length, rows: kept });
}
