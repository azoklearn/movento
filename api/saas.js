// The studio's API. POST { action, … } with the session cookie; every action
// but "me" needs a signed-in user. Errors are { error } in French; 401 = signed
// out, 402 = a quota or a plan limit ({ error, upgrade: true }).
//
//   me, onboarding-save, search, searches, prospects, prospect-save,
//   prospect-remove, outreach, sites, site-create, site-get, site-save,
//   site-editor, site-preview, site-publish, site-delete, site-domain,
//   site-generate, site-chat, site-undo, checkout, billing, cancel, track,
//   promo
//
// promo answers the permanent Studio first-month prices. Checkout always
// applies the best of that price and any founder price for the account.
//
// What a user does is written to their journey as it happens (api/_journey.js,
// read in /admin); track { kind, path?, channel?, message? } adds what only
// the page knows: the page opened ("page"), the plans shown ("plans"), a call,
// an email or a text started ("contact"), a message copied ("copy").
//
// me answers { email, plan, account, usage, hosted, onboarding, founder }:
// founder is true for a founding member (prompt-library access, or a studio
// subscription taken at the founder price that still runs), who pays
// FOUNDER_DISCOUNT % less. checkout { plan } reads nothing else from the
// request: the price comes from the plan and the session's email.
//
// A site is made from one of the studio's templates (SAAS_TEMPLATES in
// shared/saas-config.js, api/_templates.js): site.template is its id, and
// only the trades a template exists for can be searched or given to a site.
//
// site-get answers { site, url, previewUrl, html? }: site carries hasHtml,
// engine ("template", or "legacy" for a site of before the templates), design
// (its template: { id, file, title, name, kind, preview, film, tags }, or
// null), generations, generationsLeft, canUndo, readOnly and previewUrl, the
// page on this deployment for an <iframe sandbox="allow-scripts">; html is
// the site's page once it has been written.
//
// site-editor { id } answers what the editor of a template site shows:
// { site, url, previewUrl, html, template, templates, content } where content
// is { sections, fields, numbers, media, colors } (api/_templates.js,
// editorContent) and templates the ones it can be made again from.
// site-preview { id, data?, fill? } answers { html }: the page as it would be
// with those changes, nothing saved. site-save { id, data?, fill? } saves
// them; `fill` holds only what changes ({ values, numbers, media, colors,
// hidden, shown }, a null value going back to the template's).
//
// The free plan creates one site a month and sees it (site-create, then
// site-generate for its first page), but the site is readOnly: site-save,
// site-publish, site-domain, site-chat, site-undo and a second site-generate
// answer 402 { upgrade: true } with FREE_LOCKED_MESSAGE. site-delete and
// unpublishing stay allowed.
//
// site-generate { id, design? } has Claude write the site's texts into its
// template (`design`: another template's id, to make it again from that one);
// at most 3 per site, one at a time per user. site-chat { id, message, history: [{ role, content }] } asks
// the assistant for a change; one message = one unit of the monthly
// `assistant` quota, given back if it fails. Both answer in NDJSON
// (application/x-ndjson), one event a line, once the work has started:
//   {"t":"start","design":{…},"business":{name,trade,tradeLabel,city,address,phone},"ring":[{title,preview,poster}],"template":{palette,sections,slots}}   (generate)
//   {"t":"delta","v":"…"}                    a piece of the texts, as JSON (generate) or of the reply (chat)
//   {"t":"done","site":…,"url":"…","previewUrl":"…"}                          (generate)
//   {"t":"done","reply":"…","changed":bool,"left":n,"site":…,"url":"…","previewUrl":"…"}   (chat)
//   {"t":"error","error":"…"}                nothing saved, nothing counted
// site-undo { id } goes back to the page before the last change (twice: redo).
import { randomBytes } from "node:crypto";
import { LEAD_COUNTRIES, LEADS_MAX, cityKey, findPlace, searchLeads } from "./_leads.js";
import { isAccount, sessionEmail } from "./_auth.js";
import { deviceOf, note, noteOnce } from "./_journey.js";
import { notifyTelegramOnce, customerAccessLevel, methodNotAllowed, normalizeEmail } from "./_shared.js";
import { consumeQuota, createSaasAccount, effectivePlan, getSaasAccount, getUsage, parisMonth, refundQuota } from "./_saas.js";
import { isFoundingMember, promoFor, saasBillingInfo, saasCancel, saasCheckout, studioCheckoutStatus } from "./_saas-billing.js";
import { studioSeoApply, studioSeoAvailable, studioSeoCheckout, studioSeoReport, studioSeoStatus } from "./_studio-seo.js";
import { savePage, siteChat, siteGenerate, sitePayload, siteUndo } from "./_saas-ai.js";
import { createFromBrief, saveAsset } from "./_studio-brief.js";
import { recordAbView, recordDiscovery, recordVisit } from "./_onboarding-track.js";
import { recordRefStep, recordRefVisit } from "./_refs.js";
import { FREE_LOCKED_MESSAGE, NO_TEMPLATE_MESSAGE, PAID_PLANS, SAAS_PLANS, STUDIO_SUBSCRIPTIONS_OPEN, SAAS_TRADES, priceRange, siteReadOnly, studioTrade } from "../shared/saas-config.js";
import { hasTemplate as hasLayout } from "../shared/templates/index.js";
import { cleanFill, editorContent, isTemplateRecord, loadTemplate, riskySections, templateChoices, templateInfo, templatePage } from "./_templates.js";
import { customDomainsEnabled, vercelDomainClient } from "./_site-domains.js";
import { acceptTransfer, exportSite, readTransferInvite, setTransferInvite } from "./_site-delivery.js";
import {
  PROSPECTS_MAX, asObject, buildOutreach, claimSlug, cleanHost, countProspects, countPublished, defaultSiteData, deleteSite, getOnboarding,
  getOwnSite, getProspect, hoursText, insertSite, isStage, isTemplateSite, isTrade, line, listProspects, listSearches, listSites, newSiteId, pageRecord, prospectFromLead,
  prospectIds, publicSite, publishedSiteUrl, pushSearch, putProspect, putSite, redis, removeProspect, sanitizeAnswers, sanitizeSiteData, saveOnboarding,
  searchKey, siteSummary, siteUrl, text,
} from "./_saas-sites.js";

const fail = (res, status, error, extra = {}) => res.status(status).json({ error, ...extra });
const upgrade = (res, error) => fail(res, 402, error, { upgrade: true });
const median = (xs) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

async function accountOf(email) {
  return (await getSaasAccount(email)) || (await createSaasAccount(email));
}

function quotaMessage(kind, plan, limit) {
  if (!limit && kind === "searches" && plan.id !== "free") return `La recherche de clients est incluse dès la formule ${SAAS_PLANS.pro.name}. Passe à ${SAAS_PLANS.pro.name} pour trouver des commerces sans site et les contacter.`;
  if (!limit) return kind === "searches" ? "La recherche de commerces est incluse dans les formules payantes. Choisis-en une pour continuer." : "La création de sites est incluse dans les formules payantes. Choisis-en une pour générer ce site.";
  if (plan.id === "free" && kind === "sites") return `Tu as déjà personnalisé ${limit > 1 ? `tes ${limit} designs gratuits` : "ton design gratuit"} ce mois-ci. Pour en personnaliser d'autres, les modifier et les mettre en ligne, passe à Starter.`;
  if (plan.id === "free") {
    return kind === "searches"
      ? `Tu as utilisé ${limit > 1 ? `tes ${limit} recherches gratuites` : "ta recherche gratuite"} du mois. Choisis une formule pour continuer.`
      : `Tu as déjà créé ${limit > 1 ? `tes ${limit} sites gratuits` : "ton site gratuit"} ce mois-ci. Choisis une formule pour en créer d'autres.`;
  }
  return `Tu as utilisé tes ${limit} ${kind === "searches" ? "recherches" : "designs personnalisés"} du mois avec la formule ${plan.name}. Passe à la formule supérieure pour continuer.`;
}

// The businesses of a trade in a city that have no site, from OpenStreetMap,
// shared between users for 3 days. { notFound: true } for an unknown city.
async function osmSearch(trade, city, country) {
  // "osm2": the trades' tags changed with the templates.
  const key = `saas:osm2:${cityKey(country)}:${cityKey(city)}:${trade.id}`;
  const cached = asObject(await redis().get(key));
  if (cached?.leads) return cached;
  const place = await findPlace(city, country);
  if (!place) return { notFound: true };
  const all = await searchLeads(trade, place);
  const kept = all.filter((l) => l.status === "none" || l.status === "social");
  const entry = {
    place: { name: place.name, lat: place.lat ?? median(all.map((l) => l.lat)), lon: place.lon ?? median(all.map((l) => l.lon)) },
    counts: { total: all.length, none: kept.filter((l) => l.status === "none").length, social: kept.filter((l) => l.status === "social").length },
    leads: kept.slice(0, LEADS_MAX).map((l) => ({ id: l.id, name: l.name, status: l.status, phone: l.phone, email: l.email, address: l.address, lat: l.lat ?? null, lon: l.lon ?? null, hours: hoursText(l.hours), social: l.social, map: l.map, city: l.city || place.name, cuisine: l.cuisine || "" })),
    at: new Date().toISOString(),
  };
  await redis().set(key, JSON.stringify(entry), { ex: 3 * 86400 });
  return entry;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  res.setHeader("Cache-Control", "no-store");
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body && typeof body === "object" ? body : {};
  const action = String(body.action || "me");

  // A visit through a tracked link (?ref=CODE), once per browser session, and
  // the steps it leads to (api/_refs.js).
  if (action === "ref-visit") {
    try { await recordRefVisit(body, req.headers); } catch (error) { console.error("Ref visit failed:", error?.message || error); }
    return res.json({ ok: true });
  }
  if (action === "ref-step") {
    try { await recordRefStep(body); } catch (error) { console.error("Ref step failed:", error?.message || error); }
    return res.json({ ok: true });
  }
  // The plans were shown to this visitor: counted for their variant of the
  // pricing A/B test (`test`: shared/card-test.js), once per visitor.
  if (action === "ab-view") {
    try { await recordAbView(body.visitor, String(body.test || "") || undefined); } catch (error) { console.error("A/B view failed:", error?.message || error); }
    return res.json({ ok: true });
  }
  // The onboarding's screens, from anyone (no account): api/_onboarding-track.js.
  if (action === "onboarding-visit") {
    try { await recordVisit(body); } catch (error) { console.error("Onboarding visit failed:", error?.message || error); }
    return res.json({ ok: true });
  }

  try {
    const email = await sessionEmail(req);

    // "Où as-tu découvert Movento ?" on /success: a signed-in buyer, once.
    if (action === "discovery") {
      if (!email || !(await isAccount(email))) return res.status(401).json({ error: "Connecte-toi d'abord.", errorEn: "Sign in first." });
      const source = String(body.source || "");
      const ok = await recordDiscovery(email, source, body.other);
      // Said on Telegram too, once per buyer, beside the sale it belongs to.
      if (ok) {
        const label = { instagram: "Instagram", tiktok: "TikTok", twitter: "X (Twitter)", linkedin: "LinkedIn", other: "Autre" }[source];
        const other = source === "other" ? String(body.other || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80) : "";
        await notifyTelegramOnce(`disc:${email}`, `📣 ${email} a découvert Movento via : ${label}${other ? ` (${other})` : ""}`).catch(() => {});
      }
      return ok ? res.json({ ok: true }) : res.status(400).json({ error: "Réponse inconnue.", errorEn: "Unknown answer." });
    }

    if (action === "me") {
      if (!email) return res.json({ email: null, plan: SAAS_PLANS.free, account: null, usage: { searches: 0, sites: 0, assistant: 0 }, hosted: 0, onboarding: null, founder: false, libraryAccess: false, promo: promoFor() });
      const [account, usage, sites, onboarding] = await Promise.all([getSaasAccount(email), getUsage(email), listSites(email), getOnboarding(email)]);
      // founder: a founding member (prompt-library access), shown the
      // discounted prices; the checkout decides again on its own.
      const founder = await isFoundingMember(email, account);
      const libraryAccess = founder && (await customerAccessLevel(email)) === "full";
      return res.json({ email, plan: effectivePlan(account), customDomainsEnabled: customDomainsEnabled(), account: account ? { plan: account.plan, until: account.until || null, founder: Boolean(account.founder && account.subscriptionId) } : null, usage, hosted: countPublished(sites), onboarding: onboarding || null, founder, libraryAccess, promo: promoFor() });
    }

    // Kept for older clients that ask for the offer separately.
    if (action === "promo") {
      return res.json({ promo: promoFor() });
    }

    if (!email) return fail(res, 401, "Connecte-toi pour continuer.", { auth: "login" });

    // A limit of the plan met (402): where the user stood when it said so.
    const json = res.json.bind(res);
    res.json = (data) => {
      if (res.statusCode !== 402) return json(data);
      note(email, "wall", { action, error: data?.error }).finally(() => json(data));
      return res;
    };

    if (action === "track") {
      const kind = String(body.kind || "");
      const path = line(String(body.path || "").split(/[?#]/)[0], 80);
      if (kind === "page" && /^\/(app(\/|$)|tarifs$|onboarding$)/.test(path)) await note(email, "page", { path, device: deviceOf(req) });
      else if (kind === "plans") await note(email, "plans", { path, message: body.message });
      else if (kind === "contact" && ["tel", "mailto", "sms", "whatsapp"].includes(body.channel)) await note(email, "contact", { path, channel: body.channel });
      else if (kind === "copy") await noteOnce(email, "copy", path, 20, { path });
      return res.json({ ok: true });
    }

    if (action === "onboarding-save") {
      await accountOf(email);
      await saveOnboarding(email, sanitizeAnswers(body.answers));
      await note(email, "onboarding");
      return res.json({ ok: true });
    }

    if (action === "search") {
      const trade = SAAS_TRADES.find((t) => t.id === String(body.trade || ""));
      if (!trade) return fail(res, 400, "Choisis un métier.");
      const city = line(body.city, 80);
      if (cityKey(city).length < 2) return fail(res, 400, "Entre le nom d'une ville.");
      const country = LEAD_COUNTRIES.includes(body.country) ? body.country : LEAD_COUNTRIES[0];
      const cityPart = country === LEAD_COUNTRIES[0] ? cityKey(city) : `${cityKey(city)}@${cityKey(country)}`;
      const key = searchKey(email, parisMonth(), cityPart, trade.id);
      const plan = effectivePlan(await accountOf(email));
      let entry = asObject(await redis().get(key));
      let cached = Boolean(entry?.leads);
      // One run per search at a time: the same search sent twice (double
      // click, two tabs) waits for the first one instead of paying again.
      const lock = `${key}:lock`;
      if (!cached && !(await redis().set(lock, 1, { nx: true, ex: 70 }))) {
        for (let i = 0; i < 50 && !cached; i++) {
          await new Promise((r) => setTimeout(r, 1000));
          entry = asObject(await redis().get(key));
          cached = Boolean(entry?.leads);
          if (!cached && !(await redis().get(lock))) break;
        }
        if (!cached) return fail(res, 409, "Cette recherche est déjà en cours. Réessaie dans un instant.");
      }
      if (!cached) {
        try {
          const quota = await consumeQuota(email, "searches", plan);
          if (!quota.ok) return upgrade(res, quotaMessage("searches", plan, quota.limit));
          try {
            entry = await osmSearch(trade, city, country);
          } catch (error) {
            console.error("Studio search failed:", error?.message, error?.detail || "");
            await refundQuota(email, "searches");
            await note(email, "search-failed", { trade: trade.id, city, error: "OpenStreetMap ne répond pas" });
            return fail(res, 503, `Les données OpenStreetMap ne répondent pas. Réessaie dans une minute : cette recherche ne compte pas.${error?.detail ? ` (${error.detail})` : ""}`);
          }
          if (entry.notFound) {
            await refundQuota(email, "searches");
            await note(email, "search-failed", { trade: trade.id, city, error: "Ville introuvable" });
            return fail(res, 404, `Ville introuvable : « ${city} ». Vérifie l'orthographe.`);
          }
          await redis().set(key, JSON.stringify(entry), { ex: 30 * 86400 });
          // Also under the city's own name ("St Malo" -> "Saint-Malo"), which
          // is what the page re-runs from its history.
          const placePart = country === LEAD_COUNTRIES[0] ? cityKey(entry.place.name) : `${cityKey(entry.place.name)}@${cityKey(country)}`;
          if (cityKey(entry.place.name).length >= 2 && placePart !== cityPart) await redis().set(searchKey(email, parisMonth(), placePart, trade.id), JSON.stringify(entry), { ex: 30 * 86400, nx: true });
        } finally {
          await redis().del(lock);
        }
      }
      const leads = entry.leads.slice(0, plan.resultsPerSearch);
      const saved = await prospectIds(email);
      const item = { trade: trade.id, city: entry.place.name, at: new Date().toISOString(), count: entry.leads.length };
      if (country !== LEAD_COUNTRIES[0]) item.country = country;
      await pushSearch(email, item);
      await note(email, "search", { trade: trade.id, city: item.city, count: leads.length, again: cached });
      return res.json({
        place: entry.place,
        trade: trade.id,
        city: entry.place.name,
        leads: leads.map((l) => ({ ...l, price: priceRange(trade.id), saved: saved.has(l.id) })),
        counts: plan.resultsPerSearch ? {
          total: leads.length,
          none: leads.filter((lead) => lead.status === "none").length,
          social: leads.filter((lead) => lead.status === "social").length,
        } : entry.counts,
        usage: await getUsage(email),
        cached,
      });
    }

    if (action === "searches") {
      const [account, searches] = await Promise.all([getSaasAccount(email), listSearches(email)]);
      const { resultsPerSearch } = effectivePlan(account);
      return res.json({ searches: resultsPerSearch
        ? searches.map((search) => ({ ...search, count: Math.min(search.count, resultsPerSearch) }))
        : searches });
    }

    if (action === "prospects") return res.json({ prospects: await listProspects(email) });

    if (action === "prospect-save") {
      const now = new Date().toISOString();
      const id = body.lead?.id || body.id;
      let prospect = await getProspect(email, id);
      const added = !prospect;
      const stageBefore = prospect?.stage;
      const noteBefore = prospect?.note || "";
      if (!prospect) {
        if (!body.lead || typeof body.lead !== "object") return fail(res, 404, "Prospect introuvable.");
        const trade = String(body.trade || body.lead.trade || "");
        if (!isTrade(trade)) return fail(res, 400, "Choisis le métier de ce commerce.");
        prospect = prospectFromLead(body.lead, { trade, city: body.city }, now);
        if (!prospect.name) return fail(res, 400, "Le nom du commerce manque.");
        if ((await countProspects(email)) >= PROSPECTS_MAX) return fail(res, 400, `Tu as atteint ${PROSPECTS_MAX} prospects. Supprime ceux qui ne servent plus.`);
      }
      if (body.stage !== undefined) {
        if (!isStage(body.stage)) return fail(res, 400, "Étape inconnue.");
        prospect.stage = body.stage;
      }
      if (body.note !== undefined) prospect.note = text(body.note, 2000);
      if (body.id && body.trade !== undefined && isTrade(body.trade)) { prospect.trade = body.trade; prospect.price = priceRange(body.trade); }
      if (body.id && body.city !== undefined) prospect.city = line(body.city, 80);
      prospect.updatedAt = now;
      await putProspect(email, prospect);
      if (added) await note(email, "prospect-add", { name: prospect.name, trade: prospect.trade, city: prospect.city });
      if (prospect.stage !== (added ? "new" : stageBefore)) await note(email, "prospect-stage", { name: prospect.name, stage: prospect.stage, from: stageBefore });
      if (prospect.note && prospect.note !== noteBefore) await noteOnce(email, "prospect-note", prospect.id, 600, { name: prospect.name });
      return res.json({ prospect });
    }

    if (action === "prospect-remove") {
      const gone = await getProspect(email, body.id);
      if (!gone) return fail(res, 404, "Prospect introuvable.");
      await removeProspect(email, body.id);
      await note(email, "prospect-remove", { name: gone.name });
      return res.json({ ok: true });
    }

    if (action === "outreach") {
      const prospect = await getProspect(email, body.id);
      if (!prospect) return fail(res, 404, "Prospect introuvable.");
      const site = prospect.siteId ? await getOwnSite(email, prospect.siteId) : null;
      const onboarding = (await getOnboarding(email)) || {};
      // The signature typed on the campaign page wins over the onboarding's.
      const sender = line(body.sender || onboarding.firstName || onboarding.prenom || onboarding.name || "", 40);
      const phone = line(String(body.phone || "").replace(/[^\d+ .()-]/g, ""), 24);
      const plan = effectivePlan(await getSaasAccount(email));
      const readOnly = siteReadOnly(plan);
      // A free plan's unpublished site has no working link (api/site.js shows
      // a neutral page): the texts are written without one.
      const linked = site && (site.published || !readOnly);
      const out = buildOutreach(prospect, { url: linked ? publishedSiteUrl(site, plan) : "", sender, phone });
      // The follow-ups come with a paid plan: the free one sees what they are.
      if (readOnly) out.followups = out.followups.map(({ day, title }) => ({ day, title, locked: true }));
      await noteOnce(email, "outreach", prospect.id, 600, { name: prospect.name, link: Boolean(linked) });
      return res.json(out);
    }

    if (action === "sites") {
      const [account, sites] = await Promise.all([getSaasAccount(email), listSites(email)]);
      const plan = effectivePlan(account);
      return res.json({ sites: sites.map((s) => siteSummary(s, plan)), hosted: countPublished(sites), plan });
    }

    // The Studio's way in: a design and a brief (api/_studio-brief.js).
    if (action === "site-create" && body.brief) return await createFromBrief(req, res, email, body.brief, { fail, upgrade, quotaMessage, accountOf });
    if (action === "site-asset") return await saveAsset(req, res, email, body, { fail });

    if (action === "site-create") {
      let prospect = null;
      let fromLead = false;
      if (body.prospectId) {
        prospect = await getProspect(email, body.prospectId);
        if (!prospect) return fail(res, 404, "Prospect introuvable.");
      } else if (body.lead && typeof body.lead === "object") {
        prospect = await getProspect(email, body.lead.id);
        if (!prospect) fromLead = true;
      }
      // One site per prospect: asked again (from the explorer, a double
      // click), its site is opened rather than made and paid a second time.
      const existing = prospect?.siteId ? await getOwnSite(email, prospect.siteId) : null;
      if (existing) return res.json({ site: publicSite(existing, effectivePlan(await getSaasAccount(email))), existing: true });
      // A prospect of a trade of before the templates is made as the trade
      // that stands for it, when one does.
      const asked = String(body.trade || prospect?.trade || "");
      if (!asked) return fail(res, 400, "Choisis le métier de ce commerce.");
      const trade = isTrade(asked) ? asked : studioTrade(asked)?.id || "";
      if (!trade) return fail(res, 400, asked === prospect?.trade ? NO_TEMPLATE_MESSAGE : "Choisis le métier de ce commerce.");
      if (fromLead) {
        prospect = prospectFromLead(body.lead, { trade, city: body.city });
        if (!prospect.name) return fail(res, 400, "Le nom du commerce manque.");
      }

      const plan = effectivePlan(await accountOf(email));
      const quota = await consumeQuota(email, "sites", plan);
      if (!quota.ok) return upgrade(res, quotaMessage("sites", plan, quota.limit));
      try {
        const now = new Date().toISOString();
        const id = newSiteId();
        // The cuisine from OpenStreetMap: the prospect's, else the lead's (a
        // prospect saved before cuisines were kept has none).
        const source = prospect || { name: body.name, city: body.city };
        const data = defaultSiteData({ ...source, cuisine: source.cuisine || body.lead?.cuisine || "" }, trade);
        const slug = await claimSlug(data.name, data.city, id);
        const site = { id, slug, owner: email, template: "", promptLocked: true, trade, published: false, createdAt: now, updatedAt: now, domain: "", leadId: prospect?.id || "", prospectId: prospect?.id || null, data };
        if (prospect && fromLead && (await countProspects(email)) >= PROSPECTS_MAX) { site.leadId = ""; site.prospectId = null; prospect = null; }
        await insertSite(site);
        await redis().sadd(`saas:sites:${email}`, id);
        if (prospect) await putProspect(email, { ...prospect, siteId: id, updatedAt: now });
        await note(email, "site-create", { site: id, name: data.name, trade });
        return res.json({ site: publicSite(site, plan) });
      } catch (error) {
        await refundQuota(email, "sites");
        throw error;
      }
    }

    if (action === "site-generate") return await siteGenerate(req, res, email, body);
    if (action === "site-chat") return await siteChat(req, res, email, body);
    if (action === "site-undo") return await siteUndo(req, res, email, body);

    if (action === "site-export" || action === "site-transfer-invite" || action === "site-transfer-revoke") {
      const site = await getOwnSite(email, body.id);
      if (!site) return fail(res, 404, "Site introuvable.");
      const plan = effectivePlan(await getSaasAccount(email));
      if (action !== "site-transfer-revoke" && !plan.siteDelivery) return upgrade(res, "L'export du code et le transfert de sites sont inclus dans les formules Pro et Agence.");
      if (action === "site-export") {
        const html = await exportSite(site);
        return html ? res.json({ html }) : fail(res, 409, "Termine la création du site avant d'exporter son code.");
      }
      const recipient = action === "site-transfer-invite" ? normalizeEmail(body.email) : "";
      if (action === "site-transfer-invite" && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recipient) || recipient.length > 254 || recipient === email)) {
        return fail(res, 400, "Saisis une adresse email valide et différente de la tienne.");
      }
      const invite = await setTransferInvite(site, recipient);
      return invite ? res.json(invite) : fail(res, 409, "Ce site a changé de propriétaire ou a été supprimé.");
    }

    if (action === "site-transfer-info" || action === "site-transfer-accept") {
      const invited = await readTransferInvite(String(body.id || ""), String(body.token || ""), email);
      if (!invited) return fail(res, 404, "Ce lien est expiré ou destiné à une autre adresse email.");
      const plan = effectivePlan(await getSaasAccount(invited.site.owner));
      if (!plan.siteDelivery) return fail(res, 409, "Le compte qui t'a invité ne dispose plus du transfert de sites.");
      if (action === "site-transfer-info") return res.json({ name: invited.site.data?.name || "Site Movento" });
      const result = await acceptTransfer(invited, email);
      if (result === "busy") return fail(res, 409, "Ce site est en cours de modification. Réessaie dans un instant.");
      if (result !== "accepted") return fail(res, 404, "Ce lien a expiré ou a déjà été utilisé.");
      return res.json({ ok: true });
    }

    if (action === "site-get" || action === "site-editor" || action === "site-preview" || action === "site-save" || action === "site-publish" || action === "site-delete" || action === "site-domain") {
      const site = await getOwnSite(email, body.id);
      if (!site) return fail(res, 404, "Site introuvable.");
      const now = new Date().toISOString();
      const plan = effectivePlan(await getSaasAccount(email));
      const readOnly = siteReadOnly(plan);

      if (action === "site-get") return res.json(await sitePayload(site, { plan }));

      // On the free plan the site is only seen: no saving, no publishing, no
      // domain. Taking a site offline (and deleting it) is always allowed.
      const unpublishing = action === "site-publish" && body.published !== true;
      if (readOnly && (action === "site-save" || action === "site-editor" || action === "site-preview" || action === "site-domain" || (action === "site-publish" && !unpublishing))) return upgrade(res, FREE_LOCKED_MESSAGE);

      if (body.data !== undefined && (!body.data || typeof body.data !== "object" || Array.isArray(body.data))) return fail(res, 400, "Contenu du site invalide.");
      // A site made from a template: its record and what the request changes
      // of it. Null for a site of before the templates.
      const record = action === "site-editor" || action === "site-preview" || action === "site-save" ? await pageRecord(site) : null;
      const templated = isTemplateRecord(record) || (isTemplateSite(site) && !record?.html);
      const tpl = templated ? loadTemplate(record?.tpl || site.template) : null;
      if (templated && !tpl) return fail(res, 503, "Ce modèle est indisponible pour le moment. Réessaie dans un instant.");
      const fillNow = () => cleanFill(tpl, body.fill, record?.fill || { hidden: riskySections(tpl) });

      if (action === "site-editor") {
        if (!tpl) return res.json({ ...(await sitePayload(site, { plan })), template: null, templates: templateChoices(site), content: null });
        const fill = fillNow();
        const view = await sitePayload(site, { plan, withHtml: false });
        return res.json({ ...view, html: templatePage(site, { tpl: tpl.id, fill }, { url: view.url }), template: templateInfo(tpl.id), templates: templateChoices(site), content: editorContent(tpl, site, fill) });
      }

      if (action === "site-preview") {
        if (!tpl) return fail(res, 400, "Ce site n'a pas d'aperçu en direct.");
        const draft = body.data ? { ...site, data: sanitizeSiteData({ ...site.data, ...body.data }, site.data) } : site;
        return res.json({ html: templatePage(draft, { tpl: tpl.id, fill: fillNow() }, { url: siteUrl(site.slug) }) });
      }

      if (action === "site-save") {
        const before = site.data;
        if (body.data !== undefined) site.data = sanitizeSiteData({ ...site.data, ...body.data }, site.data);
        if (!tpl) {
          // A site of before the templates keeps its former layouts; it
          // moves to a template by being created again (site-generate).
          if (hasLayout(body.template)) site.template = String(body.template);
          site.updatedAt = now;
          await putSite(site);
          await noteOnce(email, "site-edit", site.id, 900, { site: site.id, name: site.data?.name });
          return res.json({ site: publicSite(site, plan) });
        }
        if (body.fill !== undefined) {
          // The texts change: what they replace is kept for one undo.
          const saved = await savePage(site, { tpl: tpl.id, fill: fillNow() }, { dataBefore: body.data !== undefined ? before : null });
          await noteOnce(email, "site-edit", site.id, 900, { site: site.id, name: site.data?.name });
          return res.json({ ...(await sitePayload(saved, { plan })), content: editorContent(tpl, saved, (await pageRecord(saved))?.fill || {}) });
        }
        site.updatedAt = now;
        await putSite(site);
        await noteOnce(email, "site-edit", site.id, 900, { site: site.id, name: site.data?.name });
        return res.json({ ...(await sitePayload(site, { plan })), content: editorContent(tpl, site, fillNow()) });
      }

      if (action === "site-publish") {
        const published = body.published === true;
        if (!published || site.published) {
          const was = Boolean(site.published);
          site.published = published;
          site.updatedAt = now;
          await putSite(site);
          if (was && !published) await note(email, "site-unpublish", { site: site.id, name: site.data?.name });
          return res.json({ site: publicSite(site, plan) });
        }
        // A template nobody wrote into still tells its demonstration business.
        if (isTemplateSite(site) && !(await pageRecord(site))) return fail(res, 400, "Ce site n'est pas encore écrit. Lance sa création, ou modifie ses textes, avant de le publier.");
        // One publication at a time per account: two at once could both
        // take the last place online.
        const lock = `saas:publock:${email}`;
        if (!(await redis().set(lock, 1, { nx: true, ex: 15 }))) return fail(res, 409, "Une autre mise en ligne est en cours. Réessaie dans un instant.");
        try {
          const sites = await listSites(email);
          if (!plan.hosted) return upgrade(res, "La mise en ligne est incluse dans les formules payantes. Choisis-en une pour publier ce site.");
          if (countPublished(sites.filter((s) => s.id !== site.id)) >= plan.hosted) return upgrade(res, `Tu as déjà ${plan.hosted} sites en ligne, le maximum de la formule ${plan.name}. Dépublie-en un ou passe à la formule supérieure.`);
          site.publishedAt = now;
          site.published = true;
          site.updatedAt = now;
          await putSite(site);
          await note(email, "site-publish", { site: site.id, name: site.data?.name, url: publishedSiteUrl(site, plan) });
          return res.json({ site: publicSite(site, plan) });
        } finally {
          await redis().del(lock);
        }
      }

      if (action === "site-delete") {
        await deleteSite(site);
        const prospectId = site.prospectId || site.leadId;
        const prospect = prospectId ? await getProspect(email, prospectId) : null;
        if (prospect?.siteId === site.id) await putProspect(email, { ...prospect, siteId: null, updatedAt: now });
        await note(email, "site-delete", { site: site.id, name: site.data?.name });
        return res.json({ ok: true });
      }

      // site-domain
      if (!customDomainsEnabled()) return fail(res, 503, "Les domaines personnalisés ne sont pas encore disponibles dans Movento.");
      if (!plan.domains) return upgrade(res, "Les noms de domaine personnalisés sont inclus dans les formules Pro et Agence.");
      const r = redis();
      const removeOld = async () => {
        if (site.domain && String(await r.get(`site:domain:${site.domain}`)) === site.id) await r.del(`site:domain:${site.domain}`);
      };
      if (!line(body.domain, 300)) {
        await removeOld();
        site.domain = "";
        delete site.domainToken;
        delete site.domainStatus;
        site.updatedAt = now;
        await putSite(site);
        return res.json({ domain: "", status: "pending", dns: [] });
      }
      const host = cleanHost(body.domain);
      if (!host) return fail(res, 400, "Ce nom de domaine n'est pas valide. Exemple : www.mon-commerce.fr");
      const ownerId = await r.get(`site:domain:${host}`);
      if (ownerId && String(ownerId) !== site.id) return fail(res, 409, "Ce domaine est déjà relié à un autre site.");
      const connect = vercelDomainClient();
      if (!connect) return fail(res, 503, "La connexion des domaines n'est pas configurée. Contacte le support Movento.");
      const token = (host === site.domain && site.domainToken) || randomBytes(16).toString("hex");
      let connection;
      try {
        connection = await connect(host, token);
      } catch (error) {
        console.error("Domain connection failed:", host, error);
        return fail(res, 502, "Impossible de vérifier le domaine pour le moment. Réessaie dans un instant.");
      }

      const latest = await getOwnSite(email, site.id);
      if (!latest) return fail(res, 404, "Site introuvable.");
      if (latest.domain !== site.domain || latest.domainToken !== site.domainToken) return fail(res, 409, "Le domaine a changé. Rouvre la fenêtre pour réessayer.");
      const { status, dns } = connection;
      if (status === "active") {
        const taken = await r.set(`site:domain:${host}`, site.id, { nx: true });
        if (!taken && String(await r.get(`site:domain:${host}`)) !== site.id) return fail(res, 409, "Ce domaine est déjà relié à un autre site.");
      }
      await putSite({ ...latest, domain: host, domainToken: token, domainStatus: status, updatedAt: now });
      if (host !== site.domain) await removeOld();
      if (host !== site.domain || status !== site.domainStatus) await note(email, "site-domain", { site: site.id, name: site.data?.name, domain: host, status });
      return res.json({ domain: host, status, dns });
    }

    if (action === "checkout") {
      const plan = String(body.plan || "");
      if (!PAID_PLANS.includes(plan)) return fail(res, 400, "Formule inconnue.");
      const holder = await accountOf(email);
      // Closed to new subscribers: only an account with a running Studio
      // subscription may still change plan.
      if (!STUDIO_SUBSCRIPTIONS_OPEN && !(holder?.subscriptionId && effectivePlan(holder).id !== "free")) {
        return fail(res, 410, "L'abonnement Studio n'est plus proposé. Découvre les prompts Movento et leurs options.");
      }
      const library = body.library === true;
      await note(email, "checkout", { plan, library });
      return saasCheckout(req, res, email, plan, { library });
    }
    if (action === "billing") return res.json(await saasBillingInfo(email));
    if (action === "checkout-status") {
      const { status, plan } = await studioCheckoutStatus(email, String(body.receipt || ""));
      return res.json({ status, plan, seoAvailable: status === "paid" && studioSeoAvailable() });
    }
    if (action === "seo-status") return res.json(await studioSeoStatus(email));
    if (action === "seo-checkout") return await studioSeoCheckout(req, res, email, String(body.receipt || ""));
    if (action === "seo-report") return await studioSeoReport(res, email, String(body.id || ""));
    if (action === "seo-apply") return await studioSeoApply(res, email);
    if (action === "cancel") {
      const out = await saasCancel(email);
      await note(email, "cancel");
      return res.json(out);
    }

    return fail(res, 400, "Action inconnue.");
  } catch (error) {
    if (error.code === "SITE_CHANGED") return fail(res, 409, error.message);
    console.error("Studio request failed:", action, error);
    if (res.headersSent) return res.end();
    return fail(res, 500, "Impossible pour le moment. Réessaie dans un instant.");
  }
}
