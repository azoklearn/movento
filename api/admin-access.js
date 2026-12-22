import { isAdminRequest } from "./_admin.js";
import { UPSELL_IDS } from "../shared/prompt-pricing.js";
import {
  auditAccessPayments,
  customerAccessLevel,
  hasFairUse,
  isAdminAuthorized,
  normalizeEmail,
  redisBlockEmail,
  redisGetAccessRecord,
  redisGetAddons,
  redisListAllAccess,
  redisListBlocked,
  redisUnblockEmail,
} from "./_shared.js";

// The access overview behind /admin.
//
// GET  — every email with something on record: full access, pack credits,
//        claimed prompts, or a block. One row each, blocked ones flagged.
// POST — { email, action: "block" | "unblock" }.
//
// A block is not the same as the "retirer l'accès" on /api/admin-lookup: that
// one deletes our Redis record and a live Whop membership puts it straight
// back, this one is checked before Whop is ever consulted and holds regardless.
//
// GET ?export=members — a CSV of everyone whose full access runs today and who
// has an option left to take, with which ones: what a mailing about the
// options needs to never offer someone what they already have.
//
// ADMIN_TOKEN-gated like the rest of /admin: this lists customer emails and can
// cut off their access.
const cell = (v) => { const x = String(v ?? ""); return /[",;\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
async function exportMembers(res) {
  // With the payment audit: it also finds those only Whop knows of.
  const { rows } = await auditAccessPayments(5000);
  const candidates = rows.filter((r) => (r.fullAccess || r.missingRecord) && !r.blocked);
  const out = [];
  for (let i = 0; i < candidates.length; i += 20) {
    out.push(...(await Promise.all(candidates.slice(i, i + 20).map(async (r) => {
      const record = await redisGetAccessRecord(r.email);
      const over = record?.accessUntil && Date.now() > Date.parse(record.accessUntil);
      // Without a record of ours still running, the sources decide (Whop, or
      // a teammate's seat, which is not in this list).
      if ((!record || over) && (await customerAccessLevel(r.email)) !== "full") return null;
      if (record?.status === "trialing" || r.payment === "trial" || r.payment === "paid_pack") return null;
      const held = await redisGetAddons(r.email);
      const left = UPSELL_IDS.filter((id) => !held.includes(id));
      if (!left.length) return null;
      const plan = String(record?.plan || r.whopPlanKind || "");
      return [
        r.email,
        record?.kind || r.whopPlanKind || "",
        left.join("+"),
        hasFairUse(record) ? "3 par jour" : "sans limite",
        /^admin_grant/.test(plan) ? "offert" : "payé",
        record?.cancelScheduled || r.cancelAtPeriodEnd ? "résilié" : "",
        String(record?.grantedAt || "").slice(0, 10),
      ];
    }))).filter(Boolean));
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="movento-abonnes-options-${new Date().toISOString().slice(0, 10)}.csv"`);
  return res.send("\ufeff" + [["email", "acces", "options_a_proposer", "copies", "origine", "resiliation", "depuis"], ...out].map((r) => r.map(cell).join(",")).join("\n"));
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");

  if (!(await isAdminRequest(req))) {
    return res.status(401).json({ error: "Non autorisé." });
  }

  try {
    if (req.method === "POST") {
      const email = normalizeEmail(req.body?.email);
      const action = String(req.body?.action || "");
      if (!email) return res.status(400).json({ error: "Email requis." });
      if (action !== "block" && action !== "unblock") {
        return res.status(400).json({ error: "Action invalide." });
      }

      if (action === "block") await redisBlockEmail(email);
      else await redisUnblockEmail(email);
      console.log(`Access ${action}ed via admin:`, email);
    }

    if (req.method === "GET" && req.query?.export === "members") return await exportMembers(res);

    // ?audit=1 additionally asks Whop who actually paid. Opt-in because it
    // walks the whole membership list, which the plain listing never needs.
    const wantsAudit = String(req.query?.audit || "") === "1";
    if (wantsAudit) {
      const [{ rows, checked, error }, blocked] = await Promise.all([auditAccessPayments(), redisListBlocked()]);
      return res.json({ rows, blocked, total: rows.length, audited: checked, auditError: error });
    }

    // Returned after a POST too, so the caller never has to re-request the list
    // to see the result of what it just did.
    const [rows, blocked] = await Promise.all([redisListAllAccess(), redisListBlocked()]);
    return res.json({ rows, blocked, total: rows.length, audited: false, auditError: null });
  } catch (error) {
    console.error("Admin access listing failed:", error);
    return res.status(500).json({ error: "Lecture impossible." });
  }
}
