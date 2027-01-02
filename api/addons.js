// The add-ons bought with lifetime (api/_shared.js, MOLLIE_ADDONS): what an
// email holds, the freelance kit's content, and the agency licence's team.
// POST { email, action, member? }.
//
//   status        what this email holds, its team and whose team it is on
//   kit           the kit's content, for an email that bought it
//   team-add      invite `member` (the buyer's email is `email`)
//   team-remove   take `member` off the team
//   leads-form    the questionnaire's choices, past searches, searches left
//   leads         businesses to contact for { trade, city, country }
//   custom        prompts made to order: requests left, lifetime's prompt of
//                 the month, and the requests made
//   custom-request  ask for the prompt of { url }, with optional { notes };
//                 with { monthly: true }, the request of the month of a lifetime
//                 bought with it (promptIncluded; the others order theirs), for
//                 the site described in { what }, { url } then being optional
//   custom-unlock   pay for a prompt after its preview: { id } → { checkoutUrl },
//                 with { wallet: true } → { token, claim, total } (Apple Pay)
//
// "custom" with { paid: id }: back from that payment, asked of Mollie when its
// webhook is not there yet.
//
// The email is the key, as everywhere on the site: there is no password. An
// add-on only counts while its buyer still has the catalogue, so a refunded
// purchase closes it.
import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import { requireSession } from "./_auth.js";
import { FREELANCE_KIT } from "./_kit.js";
import { LEAD_COUNTRIES, LEAD_TRADES, LEADS_MAX, cityKey, findPlace, searchLeads, tradeById } from "./_leads.js";
import { cleanSiteUrl, createCustomRequest, createMonthlyRequest, listCustomRequests, monthlyPrompt, ownRequest, publicRequest, readUnlock, readySeen, saveUnlock, unlockRequest } from "./_custom.js";
import { claimEntry, currencyOf, openSession, walletCustomer } from "./_order.js";
import { tooMany } from "./_paypage.js";
import { promptIncluded } from "../shared/prompt-pricing.js";
import { holdsLifetime } from "./_vote.js";
import { CUSTOM_ORDER_PRICE, CUSTOM_PROMPT_HOURS, LEADS_DAILY_SEARCHES, TEAM_MAX_INVITES, TEAM_SEATS, amountIn, customerAccessLevel, methodNotAllowed, mollieApi, mollieReady, normalizeEmail, notifyTelegram, openPayment, redisGetAccessRecord, redisGetAddons, redisGetCustomCredits, teamOwnerFor } from "./_shared.js";

const looksLikeEmail = (email) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
const parisDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const asObject = (value) => { if (typeof value !== "string") return value || null; try { return JSON.parse(value); } catch { return null; } };

// What the leads page shows of a search: the businesses that match the
// filter, capped, with how many there were of each kind.
function leadsAnswer(entry, trade, onlyNoSite) {
  const all = entry.leads || [];
  const kept = onlyNoSite ? all.filter((l) => l.status !== "site") : all;
  return {
    place: entry.place,
    trade: { id: trade.id, label: trade.label, labelEn: trade.labelEn, noun: trade.noun },
    counts: { total: all.length, none: all.filter((l) => l.status === "none").length, social: all.filter((l) => l.status === "social").length, site: all.filter((l) => l.status === "site").length },
    leads: kept.slice(0, LEADS_MAX),
    more: Math.max(0, kept.length - LEADS_MAX),
  };
}

// Lifetime's request of the month: whether it can be made, and whether its
// prompt comes with the access or is paid for after its preview.
const monthOf = async (redis, email) => {
  const included = promptIncluded(await redisGetAccessRecord(email));
  return { ...(await monthlyPrompt(redis, email)), included, ...(included ? {} : { price: CUSTOM_ORDER_PRICE }) };
};

// Back from Mollie before its webhook: the payments opened for this prompt, on
// Mollie's page or with Apple Pay. "open" when it is theirs, "failed" when the
// payment is over, "" while it is still being settled.
async function settleUnlock(redis, entry) {
  if (entry.status === "done") return "open";
  if (entry.status !== "ready") return "failed";
  const { payment, claim } = await readUnlock(redis, entry.id);
  const apple = claim ? (await claimEntry(claim))?.paymentId : "";
  const found = (await Promise.all([payment, apple].filter(Boolean).map((id) => mollieApi(`/payments/${encodeURIComponent(id)}`)))).filter((p) => p.metadata?.unlock === entry.id);
  const paid = found.find((p) => p.status === "paid");
  if (paid) { await unlockRequest(redis, entry.id, paid.id); return "open"; }
  return found.length && found.every((p) => ["failed", "canceled", "expired"].includes(p.status)) ? "failed" : "";
}

async function teamOf(redis, owner) {
  const [members, invites] = await Promise.all([redis.smembers(`team:${owner}`), redis.get(`team:invites:${owner}`)]);
  return { seats: TEAM_SEATS, members: (members || []).map(String).sort(), invitesLeft: Math.max(0, TEAM_MAX_INVITES - (Number(invites) || 0)) };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  res.setHeader("Cache-Control", "no-store");
  const email = normalizeEmail(req.body?.email);
  const action = String(req.body?.action || "status");
  if (!looksLikeEmail(email)) return res.status(400).json({ error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });

  try {
    const redis = Redis.fromEnv();
    const hasAccess = (await customerAccessLevel(email)) === "full";
    // An account's options, its team and its searches are for the browser
    // signed in as it.
    if (hasAccess && !(await requireSession(req, res, email))) return;
    const addons = hasAccess ? await redisGetAddons(email) : [];

    if (action === "status") {
      return res.json({
        hasAccess,
        addons,
        // Options are sold with the lifetime access, at checkout or afterwards
        // from the account page: only its holder can add one.
        kind: hasAccess ? (await redisGetAccessRecord(email))?.kind || null : null,
        team: addons.includes("team") ? await teamOf(redis, email) : null,
        memberOf: hasAccess ? await teamOwnerFor(email) : null,
        monthly: hasAccess && (await holdsLifetime(email)) ? await monthOf(redis, email) : null,
      });
    }

    if (action === "kit") {
      if (!addons.includes("kit")) return res.status(403).json({ error: "Le Kit freelance n'est pas sur ce compte.", errorEn: "The freelance kit is not on this account." });
      return res.json({ kit: FREELANCE_KIT });
    }

    if (action === "team-add" || action === "team-remove") {
      if (!addons.includes("team")) return res.status(403).json({ error: "La Licence agence n'est pas sur ce compte.", errorEn: "The agency licence is not on this account." });
      const member = normalizeEmail(req.body?.member);
      if (!looksLikeEmail(member)) return res.status(400).json({ error: "Entre l'adresse email de la personne.", errorEn: "Enter that person's email address." });

      if (action === "team-remove") {
        await redis.srem(`team:${email}`, member);
        // Only if this team is the one the address points at.
        if (normalizeEmail(await redis.get(`teamof:${member}`)) === email) await redis.del(`teamof:${member}`);
        return res.json({ ok: true, team: await teamOf(redis, email) });
      }

      if (member === email) return res.status(400).json({ error: "Tu fais déjà partie de ta licence.", errorEn: "You are already on your own licence." });
      const team = await teamOf(redis, email);
      if (team.members.includes(member)) return res.json({ ok: true, team });
      if (team.members.length >= TEAM_SEATS) return res.status(409).json({ error: `Les ${TEAM_SEATS} places sont prises. Retire quelqu'un pour en libérer une.`, errorEn: `All ${TEAM_SEATS} seats are taken. Remove someone to free one.` });
      if (team.invitesLeft <= 0) return res.status(409).json({ error: "Tu as utilisé toutes les invitations de cette licence. Écris-nous pour en changer.", errorEn: "This licence has used all its invitations. Write to us to change a seat." });
      const other = normalizeEmail(await redis.get(`teamof:${member}`));
      if (other && other !== email && (await redis.sismember(`team:${other}`, member))) {
        return res.status(409).json({ error: "Cette adresse fait déjà partie d'une autre équipe.", errorEn: "This address is already on another team." });
      }
      await redis.sadd(`team:${email}`, member);
      await redis.set(`teamof:${member}`, email);
      await redis.incr(`team:invites:${email}`);
      return res.json({ ok: true, team: await teamOf(redis, email) });
    }

    if (action === "custom" || action === "custom-request" || action === "custom-unlock") {
      const lifetime = hasAccess && (await holdsLifetime(email));
      if (!addons.includes("custom") && !lifetime) return res.status(403).json({ error: "Les prompts sur mesure ne sont pas sur ce compte.", errorEn: "Prompts made to order are not on this account." });
      const answer = async () => ({ credits: addons.includes("custom") ? await redisGetCustomCredits(email) : 0, monthly: lifetime ? await monthOf(redis, email) : null, hours: CUSTOM_PROMPT_HOURS, requests: (await listCustomRequests(redis, email)).map(publicRequest) });
      if (action === "custom") {
        const back = req.body?.paid ? await ownRequest(redis, req.body.paid, email) : null;
        const settled = back ? await settleUnlock(redis, back).catch((error) => { console.error("Unlock status check failed:", error); return ""; }) : null;
        const body = await answer();
        await readySeen(redis, email).catch(() => {});
        return res.json({ ...body, ...(back ? { settled } : {}) });
      }

      const host = req.headers["x-forwarded-host"] || req.headers.host;
      if (action === "custom-unlock") {
        const entry = await ownRequest(redis, req.body?.id, email);
        if (entry?.status === "done") return res.status(409).json({ error: "Ce prompt est déjà à toi.", errorEn: "This prompt is already yours.", paid: true });
        if (entry?.status !== "ready") return res.status(404).json({ error: "Demande introuvable.", errorEn: "Request not found." });
        if (!mollieReady()) return res.status(503).json({ error: "Le paiement est indisponible pour le moment.", errorEn: "Payment is unavailable right now." });
        const claim = randomBytes(18).toString("base64url");
        const description = `Movento — ${req.body?.lang === "en" ? "Prompt made to order" : "Prompt sur mesure"}${entry.what ? ` (${entry.what})` : ""}`.slice(0, 250);
        const back = `https://${host}/sur-mesure?paid=${entry.id}`;
        const metadata = { plan: "custom_order", unlock: entry.id, email, claim, ...(/^[A-Za-z0-9_-]{16,40}$/.test(String(req.body?.visitor || "")) ? { visitor: String(req.body.visitor) } : {}) };
        if (req.body?.wallet === true) {
          if (await tooMany(req, "wallet")) return res.status(429).json({ tooMany: true, error: "Trop d'essais ici.", errorEn: "Too many tries here." });
          const session = await openSession(req, { claim, plan: "custom_order", amount: amountIn(entry.price, currencyOf(req)), description, customerId: await walletCustomer(req.body.visitor), sequenceType: "oneoff", redirectUrl: back, metadata });
          await saveUnlock(redis, entry.id, { claim });
          return res.json(session);
        }
        const payment = await openPayment(req.body?.currency, (currency) => ({
          amount: amountIn(entry.price, currency),
          description,
          redirectUrl: back,
          cancelUrl: `https://${host}/sur-mesure`,
          webhookUrl: `https://${host}/api/mollie-webhook`,
          locale: req.body?.lang === "en" ? "en_US" : "fr_FR",
          metadata,
        }));
        const checkoutUrl = payment?._links?.checkout?.href;
        if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
        await saveUnlock(redis, entry.id, { payment: payment.id });
        return res.json({ checkoutUrl });
      }

      const url = cleanSiteUrl(req.body?.url);
      const dueText = (iso) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

      if (req.body?.monthly === true) {
        if (!lifetime) return res.status(403).json({ error: "Les demandes de prompt sur mesure sont réservées à l'accès à vie.", errorEn: "Asking for a made-to-order prompt comes with lifetime access." });
        const what = String(req.body?.what || "").replace(/\s+/g, " ").trim().slice(0, 200);
        if (what.length < 8) return res.status(400).json({ error: "Dis-nous en quelques mots quel site tu veux.", errorEn: "Tell us in a few words what site you want." });
        if (String(req.body?.url || "").trim() && !url) return res.status(400).json({ error: "Cette adresse de site n'est pas valide.", errorEn: "This site address is not valid." });
        const more = String(req.body?.notes || "").trim().slice(0, 2000);
        const included = promptIncluded(await redisGetAccessRecord(email));
        // Paid first for everyone else: nothing is written for a request that
        // is not (api/custom-order.js).
        if (!included) return res.status(402).json({ error: "Un prompt sur mesure se commande maintenant avant d'être écrit : va sur movento.dev/prompt-sur-mesure.", errorEn: "A made-to-order prompt is now ordered before it is written: go to movento.dev/prompt-sur-mesure.", order: "/prompt-sur-mesure" });
        const asked = await createMonthlyRequest(redis, email, { what, url, notes: more, included, lang: req.body?.lang });
        if (!asked) return res.status(409).json({ error: "Tu as déjà fait ta demande du mois.", errorEn: "You have already made this month's request." });
        await notifyTelegram(`🎁 Prompt du mois à écrire (offert, accès à vie)\n${email}\n\nSite voulu : ${what}${url ? `\nS'inspire de : ${url}` : ""}${more ? `\nPrécisions : ${more}` : ""}\n\nÀ livrer avant le ${dueText(asked.dueAt)} (heure de Paris)\nLivraison : https://${host}/admin`).catch(() => {});
        return res.json(await answer());
      }

      if (!addons.includes("custom")) return res.status(403).json({ error: "Les prompts sur mesure ne sont pas sur ce compte.", errorEn: "Prompts made to order are not on this account." });
      if (!url) return res.status(400).json({ error: "Entre l'adresse du site à recréer, par exemple https://exemple.com.", errorEn: "Enter the address of the site to recreate, for example https://example.com." });
      const notes = String(req.body?.notes || "").trim().slice(0, 800);
      const entry = await createCustomRequest(redis, email, url, notes);
      if (!entry) return res.status(409).json({ error: "Tu as utilisé toutes tes demandes. Ajoute 2 prompts sur mesure depuis ton compte.", errorEn: "You have used all your requests. Add 2 prompts made to order from your account.", credits: 0 });
      await notifyTelegram(`🎯 Prompt sur mesure demandé\n${email}\n${url}${notes ? `\nPrécisions : ${notes}` : ""}\nÀ livrer avant le ${dueText(entry.dueAt)} (heure de Paris)\nLivraison : https://${host}/admin`);
      return res.json(await answer());
    }

    if (action === "leads-form" || action === "leads") {
      if (!addons.includes("leads")) return res.status(403).json({ error: "L'option « On trouve tes clients » n'est pas sur ce compte.", errorEn: "The leads finder is not on this account." });
      const quotaKey = `leads:quota:${email}:${parisDay()}`;
      const historyKey = `leads:history:${email}`;
      const used = Number(await redis.get(quotaKey)) || 0;
      const history = asObject(await redis.get(historyKey)) || [];

      if (action === "leads-form") {
        return res.json({
          trades: LEAD_TRADES.map((t) => ({ id: t.id, label: t.label, labelEn: t.labelEn })),
          countries: LEAD_COUNTRIES,
          history,
          left: Math.max(0, LEADS_DAILY_SEARCHES - used),
        });
      }

      const trade = tradeById(String(req.body?.trade || ""));
      const city = String(req.body?.city || "").trim().slice(0, 80);
      const country = LEAD_COUNTRIES.includes(req.body?.country) ? req.body.country : LEAD_COUNTRIES[0];
      const onlyNoSite = req.body?.onlyNoSite !== false;
      if (!trade) return res.status(400).json({ error: "Choisis un type de commerce.", errorEn: "Pick a type of business." });
      if (cityKey(city).length < 2) return res.status(400).json({ error: "Entre le nom d'une ville.", errorEn: "Enter a city name." });

      // One search per trade and city, kept a week and shared by every buyer.
      const cacheKey = `leads:cache:${cityKey(country)}:${cityKey(city)}:${trade.id}`;
      let entry = asObject(await redis.get(cacheKey));
      if (!entry) {
        if (used >= LEADS_DAILY_SEARCHES) return res.status(429).json({ error: `Tu as fait tes ${LEADS_DAILY_SEARCHES} recherches du jour. Reviens demain, ou rouvre une recherche précédente.`, errorEn: `You have run your ${LEADS_DAILY_SEARCHES} searches for today. Come back tomorrow, or reopen a past search.` });
        let place;
        try {
          place = await findPlace(city, country);
        } catch (error) {
          console.error("Leads geocoding failed:", error);
          return res.status(503).json({ error: "La recherche de la ville n'a pas répondu. Réessaie dans une minute.", errorEn: "The city lookup did not answer. Try again in a minute." });
        }
        if (!place) return res.status(404).json({ error: `Ville introuvable : « ${city} » en ${country}. Vérifie l'orthographe.`, errorEn: `City not found: "${city}" in ${country}. Check the spelling.` });
        let leads;
        try {
          leads = await searchLeads(trade, place);
        } catch (error) {
          console.error("Leads search failed:", error);
          return res.status(503).json({ error: "Le serveur de données est occupé. Réessaie dans une minute : cette recherche ne compte pas.", errorEn: "The data server is busy. Try again in a minute: this search does not count." });
        }
        entry = { place: { name: place.name, label: place.label }, leads, at: new Date().toISOString() };
        await redis.set(cacheKey, entry, { ex: 7 * 86400 });
        // Counted only once it has answered.
        await redis.incr(quotaKey);
        await redis.expire(quotaKey, 2 * 86400);
      }
      const answer = leadsAnswer(entry, trade, onlyNoSite);
      const item = { trade: trade.id, city: entry.place.name, country, count: answer.counts.total, at: new Date().toISOString() };
      const next = [item, ...history.filter((h) => !(h.trade === item.trade && cityKey(h.city) === cityKey(item.city) && h.country === item.country))].slice(0, 10);
      await redis.set(historyKey, next);
      return res.json({ ...answer, history: next, left: Math.max(0, LEADS_DAILY_SEARCHES - (Number(await redis.get(quotaKey)) || 0)) });
    }

    return res.status(400).json({ error: "Action inconnue.", errorEn: "Unknown action." });
  } catch (error) {
    console.error("Add-ons request failed:", error);
    return res.status(500).json({ error: "Impossible pour le moment. Réessaie dans un instant.", errorEn: "Not possible right now. Try again in a moment." });
  }
}
