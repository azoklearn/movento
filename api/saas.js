// The studio's API. POST { action, … } with the session cookie; every action
// but "me" needs a signed-in user. Errors are { error } in French; 401 = signed
// out, 402 = a quota or a plan limit ({ error, upgrade: true }).
//
//   me, onboarding-save, search, searches, prospects, prospect-save,
//   prospect-remove, outreach, sites, site-create, site-get, site-save,
//   site-publish, site-delete, site-domain, site-generate, site-chat,
//   site-undo, checkout, billing, cancel
//
// me answers { email, plan, account, usage, hosted, onboarding, founder }:
// founder is true for a founding member (prompt-library access, or a studio
// subscription taken at the founder price that still runs), who pays
// FOUNDER_DISCOUNT % less. checkout { plan } reads nothing else from the
// request: the price comes from the plan and the session's email.
//
// site-get answers { site, url, previewUrl, html? }: site carries hasHtml,
// design ({ file, title, preview, tags } or null), generations,
// generationsLeft, canUndo, readOnly and previewUrl, the page on this
// deployment for an <iframe sandbox="allow-scripts">; html is the generated
// page when it is under 300 KB (always, for a readOnly site).
//
// The free plan creates one site a month and sees it (site-create, then
// site-generate for its first page), but the site is readOnly: site-save,
// site-publish, site-domain, site-chat, site-undo and a second site-generate
// answer 402 { upgrade: true } with FREE_LOCKED_MESSAGE. site-delete and
// unpublishing stay allowed.
//
// site-generate { id, design? } writes the site's page with Claude from a
// design of its trade (shared/studio-designs.js); at most 3 per site, one at a
// time per user. site-chat { id, message, history: [{ role, content }] } asks
// the assistant for a change; one message = one unit of the monthly
// `assistant` quota, given back if it fails. Both answer in NDJSON
// (application/x-ndjson), one event a line, once the work has started:
//   {"t":"start","design":{file,title,preview,tags},"business":{name,trade,tradeLabel,city,address,phone},"ring":[{title,preview}]}   (generate)
//   {"t":"delta","v":"…"}                    a piece of the page (generate) or of the reply (chat)
//   {"t":"done","site":…,"url":"…","previewUrl":"…"}                          (generate)
//   {"t":"done","reply":"…","changed":bool,"left":n,"site":…,"url":"…","previewUrl":"…"}   (chat)
//   {"t":"error","error":"…"}                nothing saved, nothing counted
// site-undo { id } goes back to the page before the last change (twice: redo).
import { LEAD_COUNTRIES, LEADS_MAX, cityKey, findPlace, searchLeads, tradeById } from "./_leads.js";
import { sessionEmail } from "./_auth.js";
import { methodNotAllowed } from "./_shared.js";
import { consumeQuota, createSaasAccount, effectivePlan, getSaasAccount, getUsage, parisMonth, refundQuota } from "./_saas.js";
import { isFoundingMember, saasBillingInfo, saasCancel, saasCheckout } from "./_saas-billing.js";
import { siteChat, siteGenerate, sitePayload, siteUndo } from "./_saas-ai.js";
import { FREE_LOCKED_MESSAGE, PAID_PLANS, SAAS_PLANS, priceRange, siteReadOnly, templateForTrade } from "../shared/saas-config.js";
import { readyTemplate } from "../shared/templates/index.js";
import {
  PROSPECTS_MAX, asObject, buildOutreach, claimSlug, cleanHost, countProspects, countPublished, defaultSiteData, deleteSite, getOnboarding,
  getOwnSite, getProspect, hoursText, isStage, isTemplate, isTrade, line, listProspects, listSearches, listSites, newSiteId, prospectFromLead,
  prospectIds, publicSite, pushSearch, putProspect, putSite, redis, removeProspect, sanitizeAnswers, sanitizeSiteData, saveOnboarding,
  searchKey, siteSummary, siteUrl, text,
} from "./_saas-sites.js";

const fail = (res, status, error, extra = {}) => res.status(status).json({ error, ...extra });
const upgrade = (res, error) => fail(res, 402, error, { upgrade: true });
const median = (xs) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

async function accountOf(email) {
  return (await getSaasAccount(email)) || (await createSaasAccount(email));
}

function quotaMessage(kind, plan, limit) {
  if (!limit) return kind === "searches" ? "La recherche de commerces est incluse dans les formules payantes. Choisis-en une pour continuer." : "La création de sites est incluse dans les formules payantes. Choisis-en une pour générer ce site.";
  if (plan.id === "free" && kind === "sites") return `Tu as déjà créé ${limit > 1 ? `tes ${limit} sites gratuits` : "ton site gratuit"} ce mois-ci. Pour en créer d'autres, et les modifier et les mettre en ligne, passe à Starter.`;
  if (plan.id === "free") {
    return kind === "searches"
      ? `Tu as utilisé ${limit > 1 ? `tes ${limit} recherches gratuites` : "ta recherche gratuite"} du mois. Choisis une formule pour continuer.`
      : `Tu as déjà créé ${limit > 1 ? `tes ${limit} sites gratuits` : "ton site gratuit"} ce mois-ci. Choisis une formule pour en créer d'autres.`;
  }
  return `Tu as utilisé tes ${limit} ${kind === "searches" ? "recherches" : "sites"} du mois avec la formule ${plan.name}. Passe à la formule supérieure pour continuer.`;
}

// The businesses of a trade in a city that have no site, from OpenStreetMap,
// shared between users for 3 days. { notFound: true } for an unknown city.
async function osmSearch(trade, city, country) {
  const key = `saas:osm:${cityKey(country)}:${cityKey(city)}:${trade.id}`;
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

// Vercel: adds the domain to the project when the keys are set. Null when not
// set or when Vercel refused; the domain is stored either way.
async function addVercelDomain(host) {
  const token = process.env.VERCEL_TOKEN;
  const project = process.env.VERCEL_PROJECT_ID;
  if (!token || !project) return null;
  const team = process.env.VERCEL_TEAM_ID ? `?teamId=${encodeURIComponent(process.env.VERCEL_TEAM_ID)}` : "";
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const base = `https://api.vercel.com`;
  try {
    let r = await fetch(`${base}/v10/projects/${encodeURIComponent(project)}/domains${team}`, { method: "POST", headers, body: JSON.stringify({ name: host }), signal: AbortSignal.timeout(10000) });
    let data = await r.json().catch(() => ({}));
    if (r.status === 409) {
      r = await fetch(`${base}/v9/projects/${encodeURIComponent(project)}/domains/${encodeURIComponent(host)}${team}`, { headers, signal: AbortSignal.timeout(10000) });
      data = await r.json().catch(() => ({}));
    }
    if (!r.ok) {
      console.error("Vercel domain refused:", host, r.status, data?.error?.code);
      return null;
    }
    return { verified: Boolean(data.verified), verification: Array.isArray(data.verification) ? data.verification : [] };
  } catch (error) {
    console.error("Vercel domain failed:", host, error);
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  res.setHeader("Cache-Control", "no-store");
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body && typeof body === "object" ? body : {};
  const action = String(body.action || "me");

  try {
    const email = await sessionEmail(req);

    if (action === "me") {
      if (!email) return res.json({ email: null, plan: SAAS_PLANS.free, account: null, usage: { searches: 0, sites: 0, assistant: 0 }, hosted: 0, onboarding: null, founder: false });
      const [account, usage, sites, onboarding] = await Promise.all([getSaasAccount(email), getUsage(email), listSites(email), getOnboarding(email)]);
      // founder: a founding member (prompt-library access), shown the
      // discounted prices; the checkout decides again on its own.
      const founder = await isFoundingMember(email, account);
      return res.json({ email, plan: effectivePlan(account), account: account ? { plan: account.plan, until: account.until || null, founder: Boolean(account.founder && account.subscriptionId) } : null, usage, hosted: countPublished(sites), onboarding: onboarding || null, founder });
    }

    if (!email) return fail(res, 401, "Connecte-toi pour continuer.", { auth: "login" });

    if (action === "onboarding-save") {
      await accountOf(email);
      await saveOnboarding(email, sanitizeAnswers(body.answers));
      return res.json({ ok: true });
    }

    if (action === "search") {
      const trade = tradeById(String(body.trade || ""));
      if (!trade || !isTrade(trade.id)) return fail(res, 400, "Choisis un métier.");
      const city = line(body.city, 80);
      if (cityKey(city).length < 2) return fail(res, 400, "Entre le nom d'une ville.");
      const country = LEAD_COUNTRIES.includes(body.country) ? body.country : LEAD_COUNTRIES[0];
      const cityPart = country === LEAD_COUNTRIES[0] ? cityKey(city) : `${cityKey(city)}@${cityKey(country)}`;
      const key = searchKey(email, parisMonth(), cityPart, trade.id);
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
          const plan = effectivePlan(await accountOf(email));
          const quota = await consumeQuota(email, "searches", plan);
          if (!quota.ok) return upgrade(res, quotaMessage("searches", plan, quota.limit));
          try {
            entry = await osmSearch(trade, city, country);
          } catch (error) {
            console.error("Studio search failed:", error?.message, error?.detail || "");
            await refundQuota(email, "searches");
            return fail(res, 503, `Les données OpenStreetMap ne répondent pas. Réessaie dans une minute : cette recherche ne compte pas.${error?.detail ? ` (${error.detail})` : ""}`);
          }
          if (entry.notFound) {
            await refundQuota(email, "searches");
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
      const saved = await prospectIds(email);
      const item = { trade: trade.id, city: entry.place.name, at: new Date().toISOString(), count: entry.leads.length };
      if (country !== LEAD_COUNTRIES[0]) item.country = country;
      await pushSearch(email, item);
      return res.json({
        place: entry.place,
        trade: trade.id,
        city: entry.place.name,
        leads: entry.leads.map((l) => ({ ...l, price: priceRange(trade.id), saved: saved.has(l.id) })),
        counts: entry.counts,
        usage: await getUsage(email),
        cached,
      });
    }

    if (action === "searches") return res.json({ searches: await listSearches(email) });

    if (action === "prospects") return res.json({ prospects: await listProspects(email) });

    if (action === "prospect-save") {
      const now = new Date().toISOString();
      const id = body.lead?.id || body.id;
      let prospect = await getProspect(email, id);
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
      return res.json({ prospect });
    }

    if (action === "prospect-remove") {
      if (!(await getProspect(email, body.id))) return fail(res, 404, "Prospect introuvable.");
      await removeProspect(email, body.id);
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
      const readOnly = siteReadOnly(effectivePlan(await getSaasAccount(email)));
      // A free plan's unpublished site has no working link (api/site.js shows
      // a neutral page): the texts are written without one.
      const linked = site && (site.published || !readOnly);
      const out = buildOutreach(prospect, { url: linked ? siteUrl(site.slug) : "", sender, phone });
      // The follow-ups come with a paid plan: the free one sees what they are.
      if (readOnly) out.followups = out.followups.map(({ day, title }) => ({ day, title, locked: true }));
      return res.json(out);
    }

    if (action === "sites") {
      const [account, sites] = await Promise.all([getSaasAccount(email), listSites(email)]);
      const plan = effectivePlan(account);
      return res.json({ sites: sites.map((s) => siteSummary(s, plan)), hosted: countPublished(sites), plan });
    }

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
      const trade = String(body.trade || prospect?.trade || "");
      if (!isTrade(trade)) return fail(res, 400, "Choisis le métier de ce commerce.");
      if (body.template !== undefined && body.template !== "" && !isTemplate(body.template)) return fail(res, 400, "Modèle inconnu.");
      // A trade whose template is being redone gets the fallback one.
      const template = body.template || readyTemplate(templateForTrade(trade));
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
        const site = { id, slug, owner: email, template, trade, published: false, createdAt: now, updatedAt: now, domain: "", leadId: prospect?.id || "", prospectId: prospect?.id || null, data };
        if (prospect && fromLead && (await countProspects(email)) >= PROSPECTS_MAX) { site.leadId = ""; site.prospectId = null; prospect = null; }
        await putSite(site);
        await redis().sadd(`saas:sites:${email}`, id);
        if (prospect) await putProspect(email, { ...prospect, siteId: id, updatedAt: now });
        return res.json({ site: publicSite(site, plan) });
      } catch (error) {
        await refundQuota(email, "sites");
        throw error;
      }
    }

    if (action === "site-generate") return await siteGenerate(req, res, email, body);
    if (action === "site-chat") return await siteChat(req, res, email, body);
    if (action === "site-undo") return await siteUndo(req, res, email, body);

    if (action === "site-get" || action === "site-save" || action === "site-publish" || action === "site-delete" || action === "site-domain") {
      const site = await getOwnSite(email, body.id);
      if (!site) return fail(res, 404, "Site introuvable.");
      const now = new Date().toISOString();
      const plan = effectivePlan(await getSaasAccount(email));
      const readOnly = siteReadOnly(plan);

      if (action === "site-get") return res.json(await sitePayload(site, { plan }));

      // On the free plan the site is only seen: no saving, no publishing, no
      // domain. Taking a site offline (and deleting it) is always allowed.
      const unpublishing = action === "site-publish" && body.published !== true;
      if (readOnly && (action === "site-save" || action === "site-domain" || (action === "site-publish" && !unpublishing))) return upgrade(res, FREE_LOCKED_MESSAGE);

      if (action === "site-save") {
        if (body.template !== undefined && body.template !== "") {
          if (!isTemplate(body.template)) return fail(res, 400, "Modèle inconnu.");
          site.template = body.template;
        }
        if (body.data !== undefined) {
          if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) return fail(res, 400, "Contenu du site invalide.");
          site.data = sanitizeSiteData({ ...site.data, ...body.data }, site.data);
        }
        site.updatedAt = now;
        await putSite(site);
        return res.json({ site: publicSite(site, plan) });
      }

      if (action === "site-publish") {
        const published = body.published === true;
        if (!published || site.published) {
          site.published = published;
          site.updatedAt = now;
          await putSite(site);
          return res.json({ site: publicSite(site, plan) });
        }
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
        return res.json({ ok: true });
      }

      // site-domain
      if (!plan.domains) return upgrade(res, "Les noms de domaine personnalisés sont inclus dans les formules Pro et Agence.");
      const r = redis();
      const removeOld = async () => {
        if (site.domain && String(await r.get(`site:domain:${site.domain}`)) === site.id) await r.del(`site:domain:${site.domain}`);
      };
      if (!line(body.domain, 300)) {
        await removeOld();
        site.domain = "";
        site.updatedAt = now;
        await putSite(site);
        return res.json({ domain: "", status: "pending", dns: [] });
      }
      const host = cleanHost(body.domain);
      if (!host) return fail(res, 400, "Ce nom de domaine n'est pas valide. Exemple : www.mon-commerce.fr");
      if (host !== site.domain) {
        const taken = await r.set(`site:domain:${host}`, site.id, { nx: true });
        if (!taken && String(await r.get(`site:domain:${host}`)) !== site.id) return fail(res, 409, "Ce domaine est déjà relié à un autre site.");
        await removeOld();
        site.domain = host;
      }
      const vercel = await addVercelDomain(host);
      const status = vercel?.verified ? "active" : "pending";
      site.domainStatus = status;
      site.updatedAt = now;
      await putSite(site);
      const dns = [{ type: "CNAME", name: "www", value: "cname.vercel-dns.com" }, { type: "A", name: "@", value: "76.76.21.21" }];
      for (const v of vercel?.verification || []) if (v?.type && v?.value) dns.push({ type: String(v.type), name: String(v.domain || host), value: String(v.value) });
      return res.json({ domain: host, status, dns });
    }

    if (action === "checkout") {
      const plan = String(body.plan || "");
      if (!PAID_PLANS.includes(plan)) return fail(res, 400, "Formule inconnue.");
      await accountOf(email);
      return saasCheckout(req, res, email, plan);
    }
    if (action === "billing") return res.json(await saasBillingInfo(email));
    if (action === "cancel") return res.json(await saasCancel(email));

    return fail(res, 400, "Action inconnue.");
  } catch (error) {
    console.error("Studio request failed:", action, error);
    if (res.headersSent) return res.end();
    return fail(res, 500, "Impossible pour le moment. Réessaie dans un instant.");
  }
}
