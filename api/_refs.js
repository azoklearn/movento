// Tracked links (movento.dev/?ref=CODE, src/affiliate.js): one per creator or
// collaboration. Any code works, no set-up needed. For each: the clicks, who
// came (place, device, never a name nor an IP), how far they went, what they
// bought, and what is owed to the creator (shared/ref-links.js).
//
//   ref:codes                set of the codes seen
//   ref:stats:<code>         hash: clicks (the link opened, once per browser
//                            session), returns (back later without the link),
//                            inapp (taps inside TikTok/Instagram), and per day
//                            (Paris) "d:<day>"; `sales` and `cents` are the
//                            totals of before ref:sold, no longer written
//   ref:uniq:<code>          set of the visitor ids (unique visitors)
//   ref:dims:<code>          hash "<dimension>|<value>" -> unique visitors
//   ref:visitors:<code>      zset visitor id -> first seen
//   ref:visit:<code>:<vid>   hash: one anonymous visitor            (180 days)
//   ref:step:<code>:<step>   set of the visitors who reached the step
//   ref:emails:<code>        set of the emails left (free prompts)
//   ref:sold:<code>          hash payment -> first purchase (JSON)
//   ref:extra:<code>         hash payment -> what the same buyer paid later
//                            (options, renewals, upgrade)
//   ref:refunds:<code>       hash payment -> cents given back
//   ref:buyer:<email>        the code that brought this buyer
//   ref:pay:<payment>        the code a payment is counted for
//   ref:sale:<payment>, ref:sales:<code>   the sales of before ref:sold
import { Redis } from "@upstash/redis";
import { DEFAULT_LINKS, commissionRate } from "../shared/ref-links.js";

let client;
const redis = () => (client ||= Redis.fromEnv());
const VISIT_TTL = 180 * 86400;
const VISITOR_RE = /^[A-Za-z0-9_-]{16,40}$/;
const REF_RE = /^[a-z0-9_-]{1,64}$/;
const BOTS = /bot|crawl|spider|preview|facebookexternalhit|headless|lighthouse|slurp/i;
export const REF_STEPS = ["paywall", "free", "pricing", "offer", "pay"];
// The steps a page may report; "pay" is written by the checkout itself.
const PAGE_STEPS = new Set(["paywall", "free", "pricing", "offer"]);
const DIMS = ["country", "city", "device", "os", "browser", "lang", "from", "hour"];

export const cleanRef = (code) => String(code || "").trim().toLowerCase().slice(0, 64).replace(/[^a-z0-9_-]/g, "");
const parse = (v) => { if (v && typeof v === "object") return v; try { return JSON.parse(v); } catch { return null; } };
const text = (v, max = 60) => String(v || "").replace(/[\u0000-\u001f<>|]/g, "").trim().slice(0, max);
const parisDay = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(t));
const parisHour = (t) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date(t)).slice(0, 2);
const cents = (amount) => Math.round((Number(amount?.value) || 0) * 100);

export function describeVisitor(headers = {}, body = {}) {
  const ua = String(headers["user-agent"] || "");
  let city = String(headers["x-vercel-ip-city"] || "");
  try { city = decodeURIComponent(city); } catch { /* kept as sent */ }
  const country = /^[A-Z]{2}$/.test(String(headers["x-vercel-ip-country"] || "")) ? String(headers["x-vercel-ip-country"]) : "";
  const os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "";
  const browser = /Twitter/i.test(ua) ? "Dans l'app X" : /Instagram/.test(ua) ? "Dans Instagram" : /TikTok|musical_ly|Bytedance/i.test(ua) ? "Dans TikTok" : /Edg(e|A|iOS)?\//.test(ua) ? "Edge" : /OPR\/|OPT\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /; wv\)/.test(ua) ? "Dans une app" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /AppleWebKit/.test(ua) ? "Dans une app" : "";
  return {
    country,
    city: city && country ? `${text(city)}, ${country}` : "",
    device: /iPad|Tablet/i.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "Tablette" : /Mobi|iPhone|iPod/i.test(ua) ? "Mobile" : "Ordinateur",
    os,
    browser,
    lang: (/^[a-z]{2,3}/i.exec(String(body.lang || "")) || [""])[0].toLowerCase(),
    from: /^[a-z0-9.-]{3,60}$/i.test(String(body.from || "")) ? String(body.from).toLowerCase().replace(/^www\./, "").replace(/^(t\.co|(mobile\.)?twitter\.com)$/, "x.com") : "",
  };
}

// A visit: `link` when the page was opened with ?ref= in its address, else
// the return of someone the link brought before.
export async function recordRefVisit(body, headers = {}) {
  const ref = cleanRef(body?.ref);
  if (!REF_RE.test(ref) || BOTS.test(String(headers["user-agent"] || ""))) return false;
  const now = Date.now();
  const r = redis();
  const p = r.pipeline();
  p.sadd("ref:codes", ref);
  if (body.inapp === true) {
    p.hincrby(`ref:stats:${ref}`, "inapp", 1);
    await p.exec();
    return true;
  }
  const link = body.link !== false;
  p.hincrby(`ref:stats:${ref}`, link ? "clicks" : "returns", 1);
  if (link) p.hincrby(`ref:stats:${ref}`, `d:${parisDay(now)}`, 1);
  const vid = VISITOR_RE.test(String(body.visitor || "")) ? String(body.visitor) : "";
  if (vid) p.sadd(`ref:uniq:${ref}`, vid);
  await p.exec();
  if (!vid) return true;

  const key = `ref:visit:${ref}:${vid}`;
  const fresh = Number(await r.hsetnx(key, "at", now)) === 1;
  const q = r.pipeline();
  q.hset(key, { last: now });
  q.hincrby(key, "visits", 1);
  if (fresh) {
    const who = { ...describeVisitor(headers, body), hour: parisHour(now) };
    const known = Object.fromEntries(Object.entries(who).filter(([k, v]) => v && k !== "hour"));
    if (Object.keys(known).length) q.hset(key, known);
    for (const dim of DIMS) if (who[dim]) q.hincrby(`ref:dims:${ref}`, `${dim}|${who[dim]}`, 1);
    q.zadd(`ref:visitors:${ref}`, { score: now, member: vid });
  }
  q.expire(key, VISIT_TTL);
  await q.exec();
  return true;
}

async function addStep(code, visitor, step) {
  const ref = cleanRef(code);
  if (!REF_RE.test(ref) || !VISITOR_RE.test(String(visitor || ""))) return;
  const key = `ref:visit:${ref}:${visitor}`;
  const p = redis().pipeline();
  p.sadd("ref:codes", ref);
  p.sadd(`ref:step:${ref}:${step}`, String(visitor));
  p.hset(key, { [`s_${step}`]: Date.now() });
  p.expire(key, VISIT_TTL);
  await p.exec();
}
export async function recordRefStep(body) {
  if (PAGE_STEPS.has(body?.step)) await addStep(body.ref, body.visitor, body.step);
}
// A payment page opened. Never throws: the checkout must not depend on it.
export async function recordRefCheckout(code, visitor) {
  try { await addStep(code, visitor, "pay"); } catch (error) { console.error("Ref checkout failed:", error?.message || error); }
}
export async function recordRefEmail(code, email) {
  try {
    const ref = cleanRef(code);
    if (REF_RE.test(ref) && email) await redis().sadd(`ref:emails:${ref}`, email);
  } catch (error) { console.error("Ref email failed:", error?.message || error); }
}

/**
 * A paid Mollie payment, counted for the link that brought it. Called by the
 * webhook and by the claim, in any order and more than once: a payment is one
 * line, and the email joins it when it is known (it is asked after paying, so
 * a buyer who never gives it still counts). Never throws. Returns the code.
 */
export async function trackRefPayment(payment, plan, email, renewal = false) {
  try {
    if (!payment?.id || payment.mode === "test") return "";
    const r = redis();
    const direct = !renewal && plan !== "addons" && plan !== "mcp" ? cleanRef(payment.metadata?.ref) : "";
    const ref = direct || (email ? cleanRef(await r.get(`ref:buyer:${email}`)) : "");
    if (!REF_RE.test(ref)) return "";
    // Counted before ref:sold existed: in the old totals already.
    const old = await r.get(`ref:sale:${payment.id}`);
    if (email && direct) await r.set(`ref:buyer:${email}`, ref, { nx: true });
    await r.set(`ref:pay:${payment.id}`, ref);
    if (old) return ref;
    const key = `ref:${direct ? "sold" : "extra"}:${ref}`;
    const known = parse(await r.hget(key, payment.id));
    if (known && (known.email || !email)) return ref;
    const vid = VISITOR_RE.test(String(payment.metadata?.visitor || "")) ? String(payment.metadata.visitor) : "";
    const line = { at: Date.parse(payment.paidAt || payment.createdAt || "") || Date.now(), plan: plan || "", amount: cents(payment.amount) / 100, vid, ...known, email: email || "", ...(direct ? {} : { kind: renewal ? "renewal" : plan === "addons" || plan === "mcp" ? "option" : "purchase" }) };
    const p = r.pipeline();
    p.sadd("ref:codes", ref);
    // Without an email, never over a line that has one (the claim may have
    // written it a moment ago).
    if (email) p.hset(key, { [payment.id]: JSON.stringify(line) });
    else p.hsetnx(key, payment.id, JSON.stringify(line));
    await p.exec();
    return ref;
  } catch (error) {
    console.error("Ref payment failed:", error?.message || error);
    return "";
  }
}

// Money given back, in part or in full, or taken by the bank: off the
// commission. Written as the payment's total, so a repeated call is harmless.
export async function trackRefRefund(payment) {
  try {
    const back = Math.min(cents(payment?.amount), cents(payment?.amountRefunded) + cents(payment?.amountChargedBack));
    if (!payment?.id || back <= 0) return;
    const ref = cleanRef((await redis().get(`ref:pay:${payment.id}`)) || (await redis().get(`ref:sale:${payment.id}`)));
    if (REF_RE.test(ref)) await redis().hset(`ref:refunds:${ref}`, { [payment.id]: back });
  } catch (error) {
    console.error("Ref refund failed:", error?.message || error);
  }
}

const sum = (list, pick) => list.reduce((n, x) => n + (Number(pick(x)) || 0), 0);
const euros = (n) => Math.round(n * 100) / 100;

/** One link in full, for /admin. */
export async function refDetail(code) {
  const ref = cleanRef(code);
  if (!REF_RE.test(ref)) return null;
  const r = redis();
  const [stats, uniques, dims, sold, extra, refunds, legacy, emails, vids, ...steps] = await Promise.all([
    r.hgetall(`ref:stats:${ref}`), r.scard(`ref:uniq:${ref}`), r.hgetall(`ref:dims:${ref}`),
    r.hgetall(`ref:sold:${ref}`), r.hgetall(`ref:extra:${ref}`), r.hgetall(`ref:refunds:${ref}`),
    r.lrange(`ref:sales:${ref}`, 0, 199), r.scard(`ref:emails:${ref}`),
    r.zrange(`ref:visitors:${ref}`, 0, 199, { rev: true }),
    ...REF_STEPS.map((s) => r.scard(`ref:step:${ref}:${s}`)),
  ]);
  const back = Object.fromEntries(Object.entries(refunds || {}).map(([id, c]) => [id, (Number(c) || 0) / 100]));
  const lines = (hash) => Object.entries(hash || {}).map(([id, v]) => ({ id, ...parse(v), refunded: back[id] || 0 }));
  const sales = lines(sold);
  const later = lines(extra).sort((a, b) => b.at - a.at);

  // The visitors on show, and those behind the sales.
  const wanted = [...new Set([...(vids || []).map(String), ...sales.map((s) => s.vid).filter(Boolean)])];
  const visits = {};
  if (wanted.length) {
    const p = r.pipeline();
    for (const v of wanted) p.hgetall(`ref:visit:${ref}:${v}`);
    (await p.exec()).forEach((v, i) => { if (v) visits[wanted[i]] = v; });
  }
  const buyers = new Set(sales.map((s) => s.vid).filter(Boolean));
  const profile = (v) => ({ country: v?.country || "", city: v?.city || "", device: v?.device || "", os: v?.os || "", browser: v?.browser || "", lang: v?.lang || "", from: v?.from || "" });
  const visitors = (vids || []).map(String).filter((v) => visits[v]).map((v) => ({
    at: Number(visits[v].at) || null, visits: Number(visits[v].visits) || 1, ...profile(visits[v]),
    steps: REF_STEPS.filter((s) => visits[v][`s_${s}`]), bought: buyers.has(v),
  }));

  const breakdown = Object.fromEntries(DIMS.map((d) => [d, []]));
  for (const [field, n] of Object.entries(dims || {})) {
    const cut = field.indexOf("|");
    breakdown[field.slice(0, cut)]?.push([field.slice(cut + 1), Number(n) || 0]);
  }
  for (const d of DIMS) breakdown[d].sort(d === "hour" ? (a, b) => a[0].localeCompare(b[0]) : (a, b) => b[1] - a[1]);

  const oldSales = (legacy || []).map(parse).filter(Boolean).map((s) => ({ ...s, refunded: 0 }));
  const count = (Number(stats?.sales) || 0) + sales.length;
  const revenue = (Number(stats?.cents) || 0) / 100 + sum(sales, (s) => s.amount);
  const laterIds = new Set(later.map((s) => s.id));
  const refunded = sum(Object.entries(back).filter(([id]) => !laterIds.has(id)), ([, n]) => n);
  const rate = commissionRate(ref);
  return {
    ref, rate,
    clicks: Number(stats?.clicks) || 0, returns: Number(stats?.returns) || 0, inapp: Number(stats?.inapp) || 0,
    uniques: Number(uniques) || 0, emails: Number(emails) || 0,
    steps: Object.fromEntries(REF_STEPS.map((s, i) => [s, Number(steps[i]) || 0])),
    sales: count, revenue: euros(revenue), refunded: euros(refunded), net: euros(revenue - refunded),
    commission: rate ? euros((revenue - refunded) * rate) : null,
    later: euros(sum(later, (s) => s.amount - s.refunded)),
    days: Object.entries(stats || {}).filter(([k]) => k.startsWith("d:")).map(([k, n]) => [k.slice(2), Number(n) || 0]).sort((a, b) => a[0].localeCompare(b[0])).slice(-30),
    breakdown,
    list: [...sales, ...oldSales].sort((a, b) => b.at - a.at).slice(0, 200).map(({ vid, ...s }) => ({ ...s, ...profile(visits[vid]) })),
    laterList: later.slice(0, 100).map(({ vid, ...s }) => s),
    visitors,
  };
}

/** Every link, the ones earning first; those set up show before any click. */
export async function refReport() {
  const codes = [...new Set([...DEFAULT_LINKS, ...((await redis().smembers("ref:codes")) || []).map(String)])];
  const rows = await Promise.all(codes.map(async (ref) => {
    const d = await refDetail(ref);
    return d && { ref, rate: d.rate, clicks: d.clicks, uniques: d.uniques, sales: d.sales, net: d.net, commission: d.commission };
  }));
  return rows.filter(Boolean).sort((a, b) => Number(DEFAULT_LINKS.includes(b.ref)) - Number(DEFAULT_LINKS.includes(a.ref)) || b.net - a.net || b.clicks - a.clicks);
}
