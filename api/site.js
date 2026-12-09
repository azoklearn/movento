// A studio site, served at /s/<slug> or at the root of its public hostname.
//
// These pages are on movento.dev, the app's own origin, and hold what users
// typed: the sandbox CSP gives them an opaque origin, so no script on them can
// read the app's cookies or call its API.
//
// A site not published (or whose owner's plan no longer hosts sites) is still
// shown: it is the preview sent to the business. It carries a small bar and is
// kept out of search engines.
//
// Except a site never published whose owner is on the free plan: the free
// plan sees its site in the app (site-get's inline page), not at a link it
// could send. That link answers a neutral page, with nothing of the business.
// A site published on a paid plan and then left on free keeps the bar.
//
// A site made from a template (api/_templates.js) is drawn from it on every
// request, inside the same sandbox.
//
// Sites of before the templates stay as they were: a page written whole by
// Claude is served as that page, with the sandbox and, on top, a list of where
// it may load from (scripts only from the CDNs of shared/studio-designs.js,
// fetches only from those and the designs' media hosts, pictures, video and
// fonts from any https host); without a page, the site's former renderer.
import { renderSite } from "../shared/templates/index.js";
import { STUDIO_MEDIA_HOSTS, STUDIO_SCRIPT_HOSTS, STUDIO_STYLE_HOSTS } from "../shared/studio-designs.js";
import { effectivePlan, getSaasAccount } from "./_saas.js";
import { siteReadOnly } from "../shared/saas-config.js";
import { canUseStudioSubdomain, cleanHost, isTemplateSite, pageRecord, publishedSiteUrl, siteByDomain, siteBySlug, siteByStudioSubdomain, studioSubdomain } from "./_saas-sites.js";
import { customDomainsEnabled } from "./_site-domains.js";
import { isTemplateRecord, templatePage } from "./_templates.js";
import { readAsset } from "./_studio-brief.js";

const SANDBOX = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms";
const CSP = SANDBOX;
const GENERATED_CSP = [
  SANDBOX,
  "default-src 'none'",
  `script-src 'unsafe-inline' ${STUDIO_SCRIPT_HOSTS.join(" ")}`,
  `style-src 'unsafe-inline' ${STUDIO_STYLE_HOSTS.join(" ")}`,
  "font-src https: data:",
  "img-src https: data: blob:",
  "media-src https: data: blob:",
  `connect-src ${[...STUDIO_SCRIPT_HOSTS, ...STUDIO_MEDIA_HOSTS].join(" ")} data: blob:`,
  "worker-src blob:",
  "frame-src https://www.google.com https://maps.google.com https://www.openstreetmap.org https://www.youtube-nocookie.com https://player.vimeo.com",
  "form-action mailto:",
  "base-uri 'none'",
].join("; ");
const BAR = `<div aria-hidden="true" style="height:48px"></div><a href="https://movento.dev/" target="_blank" rel="noopener" style="position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147483647;display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:8px 16px;border-radius:999px;background:rgba(10,10,11,.92);color:#fff;font:500 13px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;text-decoration:none;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.35);white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis">Aperçu — site créé avec movento.dev</a>`;

const page = (title, message, link = true) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0b;color:#fff;font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;padding:24px;box-sizing:border-box;text-align:center}h1{font-size:28px;letter-spacing:-.03em;margin:0 0 8px}p{color:rgba(255,255,255,.6);margin:0 0 24px}a{display:inline-block;padding:12px 20px;border-radius:999px;background:#fff;color:#000;text-decoration:none;font-weight:600}</style></head><body><main><h1>${title}</h1><p>${message}</p>${link ? `<a href="https://movento.dev/">Aller sur movento.dev</a>` : ""}</main></body></html>`;

function send(res, status, html, { index = false, cache = "public, s-maxage=60", csp = CSP } = {}) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Security-Policy", csp);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", cache);
  if (!index) res.setHeader("X-Robots-Tag", "noindex");
  return res.status(status).send(html);
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Méthode non autorisée.");
  }
  // A picture given with a Studio brief (api/_studio-brief.js).
  if (req.query?.asset) {
    try {
      const a = await readAsset(String(req.query.asset));
      if (!a) return res.status(404).send("Image introuvable.");
      res.setHeader("Content-Type", a.type);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.status(200).send(a.body);
    } catch (error) {
      console.error("Site asset failed:", error);
      return res.status(500).send("Image indisponible.");
    }
  }
  const slug = String(req.query?.slug || "").toLowerCase();
  const subdomain = studioSubdomain(req.headers?.host);
  const customDomain = !subdomain && req.query?.customDomain === "1";
  const host = customDomain ? cleanHost(req.headers.host) : null;
  const delivery = subdomain || customDomain ? { cache: "no-store" } : {};
  const notFound = () => send(res, 404, page("Site introuvable", "Ce site n'est pas disponible à cette adresse."), delivery);
  try {
    if (customDomain && !customDomainsEnabled()) return notFound();
    if (subdomain && req.query?.studioPath) return notFound();
    const site = subdomain ? await siteByStudioSubdomain(subdomain) : customDomain ? await siteByDomain(host) : await siteBySlug(slug);
    if (!site) return notFound();
    const plan = effectivePlan(await getSaasAccount(site.owner));
    if (subdomain && !canUseStudioSubdomain(site, plan)) return notFound();
    if (customDomain && (!site.published || !plan.domains)) return notFound();
    if (!site.published && siteReadOnly(plan)) return send(res, 200, page("Ce site est en préparation.", "Il sera bientôt disponible.", false), { cache: "no-store" });
    const live = Boolean(site.published) && plan.hosted > 0;
    const url = subdomain ? `https://${subdomain}.movento.dev/` : customDomain ? `https://${host}/` : publishedSiteUrl(site, plan);
    if (!subdomain && !customDomain && live && new URL(url).pathname === "/") res.setHeader("Link", `<${url}>; rel="canonical"`);
    const record = await pageRecord(site);
    if (isTemplateRecord(record) || (isTemplateSite(site) && !record?.html)) {
      // Not written yet: the template still holds its demonstration business.
      if (!record) return send(res, 200, page("Ce site est en préparation.", "Il sera bientôt disponible.", false), { cache: "no-store" });
      const html = templatePage(site, record, { url, bar: !live });
      if (!html) throw new Error(`template missing: ${record?.tpl || site.template}`);
      return send(res, 200, html, { ...delivery, index: live });
    }
    const generated = typeof record?.html === "string" && record.html ? record.html : null;
    let html = generated || renderSite(site);
    if (!live) {
      const at = html.lastIndexOf("</body>");
      html = at === -1 ? html + BAR : html.slice(0, at) + BAR + html.slice(at);
    }
    return send(res, 200, html, { ...delivery, index: live, csp: generated ? GENERATED_CSP : CSP });
  } catch (error) {
    console.error("Site render failed:", slug, error);
    return send(res, 500, page("Site indisponible", "Ce site ne peut pas s'afficher pour le moment. Réessaie dans un instant."), { cache: "no-store" });
  }
}
