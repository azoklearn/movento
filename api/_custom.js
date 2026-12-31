// Prompts made to order (MOLLIE_ADDONS.custom in api/_shared.js): the buyer
// names a site, its prompt is written by hand and delivered on /sur-mesure.
//
//   custom:credits:<email>   requests the email may still make
//   custom:req:<id>          one request: who, which site, where it stands
//   custom:list:<email>      the email's requests, newest first
//   custom:month:<email>     lifetime's request of the month, gone when the
//                            next one can be made
//   custom:ready:<email>     the prompt delivered last and not opened yet: the
//                            site says so when its owner comes back
//   custom:unlock:<id>       how a prompt is being paid for: { payment, claim }
//   custom:open              requests waiting for their prompt, oldest first
//   custom:closed            the last ones delivered or refused, for /admin
import { randomBytes } from "node:crypto";
import { LIFETIME_PROMPT_DAYS } from "../shared/prompt-pricing.js";
import { CUSTOM_ORDER_HOURS, CUSTOM_PROMPT_HOURS } from "./_shared.js";

const asObject = (value) => { if (typeof value !== "string") return value || null; try { return JSON.parse(value); } catch { return null; } };

// The site to recreate, as a plain http(s) address. The address is only ever
// shown as a link, never fetched from here.
export function cleanSiteUrl(value) {
  let raw = String(value || "").trim();
  if (!raw || raw.length > 300 || /\s/.test(raw)) return "";
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    const u = new URL(raw);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return "";
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return "";
    return u.href;
  } catch {
    return "";
  }
}

const readMany = async (redis, ids) => (ids.length ? (await redis.mget(...ids.map((id) => `custom:req:${id}`))).map(asObject).filter(Boolean) : []);

// What the buyer sees of a request: everything but whose it is. The prompt
// itself only when it is theirs ("done"): one still to be paid for ("ready")
// shows its preview, never a word of it.
export const publicRequest = ({ id, url, what, monthly, notes, status, createdAt, dueAt, deliveredAt, prompt, preview, price, reason, kind, brand, images }) => ({ id, url, what: what || "", monthly: Boolean(monthly), notes, status, createdAt, dueAt, deliveredAt: deliveredAt || null, prompt: status === "done" ? prompt || "" : "", preview: preview || "", ...(status === "ready" ? { price } : {}), reason: reason || "", kind: kind || "", brand: brand || "", images: images || 0 });

export async function listCustomRequests(redis, email) {
  return readMany(redis, (await redis.lrange(`custom:list:${email}`, 0, 49)).map(String));
}

// Takes one of the email's requests and records the site. Null when none is
// left: the count is taken first, so two tabs cannot spend the same one.
export async function createCustomRequest(redis, email, url, notes, now = Date.now()) {
  const left = await redis.decr(`custom:credits:${email}`);
  if (left < 0) {
    await redis.incr(`custom:credits:${email}`);
    return null;
  }
  const id = randomBytes(9).toString("base64url");
  const entry = { id, email, url, notes, status: "pending", createdAt: new Date(now).toISOString(), dueAt: new Date(now + CUSTOM_PROMPT_HOURS * 3600 * 1000).toISOString() };
  await redis.set(`custom:req:${id}`, entry);
  await redis.lpush(`custom:list:${email}`, id);
  await redis.zadd("custom:open", { score: now, member: id });
  return entry;
}

// The same day next month, or its last day when it is shorter.
export function aMonthAfter(ms) {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}

// Lifetime's request of the month (LIFETIME_PROMPT_DAYS): whether it can be
// made, and since when again if not.
export async function monthlyPrompt(redis, email) {
  const used = asObject(await redis.get(`custom:month:${email}`));
  return used ? { left: 0, next: used.next } : { left: 1, next: null };
}

// Makes it: the site in the buyer's words, with an address it can take after.
// `included`: the prompt is theirs once written (promptIncluded); otherwise they
// see the result first. Null when this month's is already used; taken first, so
// two tabs get one.
export async function createMonthlyRequest(redis, email, { what, url, notes, included = false, lang = "" }, now = Date.now()) {
  const id = randomBytes(9).toString("base64url");
  const next = aMonthAfter(now);
  if (!(await redis.set(`custom:month:${email}`, { id, next: new Date(next).toISOString() }, { nx: true, ex: Math.ceil((next - now) / 1000) }))) return null;
  const entry = { id, email, what, url, notes, ...(included ? { monthly: true } : { ask: true }), ...(lang === "en" ? { lang } : {}), status: "pending", createdAt: new Date(now).toISOString(), dueAt: new Date(now + LIFETIME_PROMPT_DAYS * 86400 * 1000).toISOString() };
  try {
    await redis.set(`custom:req:${id}`, entry);
    await redis.lpush(`custom:list:${email}`, id);
    await redis.zadd("custom:open", { score: now, member: id });
  } catch (error) {
    await redis.del(`custom:month:${email}`).catch(() => {});
    throw error;
  }
  return entry;
}

export async function adminCustomRequests(redis) {
  const [open, closed] = await Promise.all([redis.zrange("custom:open", 0, -1), redis.lrange("custom:closed", 0, 19)]);
  const [pending, recent] = await Promise.all([readMany(redis, open.map(String)), readMany(redis, closed.map(String))]);
  return { pending, recent };
}

// Delivers or refuses a request still waiting. With a `price`, the buyer sees
// `preview` (a film, a picture or a page) and opens the prompt by paying it. A
// refusal gives the request back. Null when it is unknown or already closed.
export async function closeCustomRequest(redis, id, { prompt = "", preview = "", price = 0, reason = "" }, now = Date.now()) {
  const entry = asObject(await redis.get(`custom:req:${id}`));
  if (!entry || entry.status !== "pending") return null;
  // Whoever takes it off the waiting list closes it: a double click, or two
  // tabs of /admin, close it once.
  if (!(await redis.zrem("custom:open", id))) return null;
  const closed = prompt
    ? { ...entry, status: price ? "ready" : "done", prompt, ...(preview ? { preview } : {}), ...(price ? { price } : {}), deliveredAt: new Date(now).toISOString() }
    : { ...entry, status: "refused", reason, deliveredAt: new Date(now).toISOString() };
  await redis.set(`custom:req:${id}`, closed);
  await redis.lpush("custom:closed", id);
  await redis.ltrim("custom:closed", 0, 49);
  // Said on the site to its owner; an order on its own has its private link.
  if (prompt && !entry.order) await redis.set(`custom:ready:${entry.email}`, id);
  // A refused order (paid on its own, api/custom-order.js) is refunded by
  // hand; only a request taken from an option's credits gives one back.
  // Lifetime's request of the month can be made again at once.
  if (!prompt && (entry.monthly || entry.ask)) await freeMonth(redis, entry);
  else if (!prompt && !entry.order) await redis.incr(`custom:credits:${entry.email}`);
  return closed;
}

async function freeMonth(redis, { id, email }) {
  if (asObject(await redis.get(`custom:month:${email}`))?.id === id) await redis.del(`custom:month:${email}`);
}
async function notReady(redis, { id, email }) {
  if (String((await redis.get(`custom:ready:${email}`)) || "") === id) await redis.del(`custom:ready:${email}`);
}

/** One request, for the address it belongs to only. */
export async function ownRequest(redis, id, email) {
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(String(id || ""))) return null;
  const entry = asObject(await redis.get(`custom:req:${id}`));
  return entry?.email === email ? entry : null;
}

/** The prompt that waits for this address, as the site shows it; null when none. */
export async function readyPrompt(redis, email) {
  const entry = await ownRequest(redis, await redis.get(`custom:ready:${email}`), email);
  return entry && ["ready", "done"].includes(entry.status) ? { ...publicRequest(entry), prompt: "" } : null;
}
/** Their page of prompts was opened: one that is theirs needs no telling again. */
export async function readySeen(redis, email) {
  const waiting = await readyPrompt(redis, email);
  if (waiting?.status === "done") await notReady(redis, { id: waiting.id, email });
}

const unlockKey = (id) => `custom:unlock:${id}`;
export async function readUnlock(redis, id) { return asObject(await redis.get(unlockKey(id))) || {}; }
export async function saveUnlock(redis, id, more) { await redis.set(unlockKey(id), { ...(await readUnlock(redis, id)), ...more }, { ex: 30 * 86400 }); }

/** Paid: the prompt is theirs, and another can be asked for. Said again of the
 *  same payment, or paid twice, it changes nothing more. */
export async function unlockRequest(redis, id, paymentId, now = Date.now()) {
  const entry = asObject(await redis.get(`custom:req:${id}`));
  if (entry?.status !== "ready") return entry;
  const open = { ...entry, status: "done", payment: paymentId || "", paidAt: new Date(now).toISOString() };
  await redis.set(`custom:req:${id}`, open);
  await notReady(redis, entry);
  await freeMonth(redis, entry);
  return open;
}
/** Its payment given back: the prompt closes. False when it was not opened by it. */
export async function relockRequest(redis, id, paymentId) {
  const entry = asObject(await redis.get(`custom:req:${id}`));
  if (!entry || entry.status !== "done" || !paymentId || entry.payment !== paymentId) return false;
  await redis.set(`custom:req:${id}`, { ...entry, status: "refunded" });
  return true;
}

// A prompt made to order, bought on its own by anyone (api/custom-order.js,
// the page /prompt-sur-mesure): 49 €, one site, delivered in
// CUSTOM_ORDER_HOURS on a private link (?order=<id>&k=<key>).
//
//   customorder:<id>          the brief until it is paid: email, key, kind,
//                             url, brand, notes, images, payment
//   customorder:img:<id>:<n>  its pictures, as data URLs (n = 0..5)
//
// Once paid it becomes an ordinary request (custom:req:<id>, the same id) in
// custom:open, so /admin delivers it like the others.
export const ORDER_MAX_IMAGES = 6;
const ORDER_TTL = 120 * 86400;
// `early`: kept while the form is being filled, for its Apple Pay button. Three
// days, unless it is ordered.
const orderTtl = (order) => (order.early ? 3 * 86400 : ORDER_TTL);
const keepImages = (redis, order) => Promise.all(Array.from({ length: order.images || 0 }, (_, n) => redis.expire(`customorder:img:${order.id}:${n}`, ORDER_TTL)));
export const saveOrder = (redis, order) => redis.set(`customorder:${order.id}`, order, { ex: orderTtl(order) });
export async function createOrderDraft(redis, { email, kind, url, brand, notes, early }) {
  const id = randomBytes(9).toString("base64url");
  const key = randomBytes(18).toString("base64url");
  const draft = { id, key, email, kind, url, brand, notes, images: 0, ...(early ? { early: true } : {}), createdAt: new Date().toISOString() };
  await saveOrder(redis, draft);
  return draft;
}
// The brief changed before it is paid. Fewer pictures than before: the last
// ones are no longer counted.
export async function updateOrderDraft(redis, order, { email, kind, url, brand, notes, images, early }) {
  const kept = Number.isInteger(images) && images >= 0 ? Math.min(order.images || 0, images) : order.images || 0;
  const next = { ...order, email, kind, url, brand, notes, images: kept, early: Boolean(order.early && early) };
  await saveOrder(redis, next);
  if (order.early && !next.early) await keepImages(redis, next);
}
export async function readOrder(redis, id) {
  return /^[A-Za-z0-9_-]{12}$/.test(String(id || "")) ? asObject(await redis.get(`customorder:${id}`)) : null;
}
export async function saveOrderImage(redis, order, n, dataUrl) {
  await redis.set(`customorder:img:${order.id}:${n}`, dataUrl, { ex: orderTtl(order) });
  if (n + 1 > (order.images || 0)) await saveOrder(redis, { ...order, images: n + 1 });
}
export async function orderImages(redis, id, count) {
  const keys = Array.from({ length: Math.min(ORDER_MAX_IMAGES, Number(count) || 0) }, (_, n) => `customorder:img:${id}:${n}`);
  return keys.length ? (await redis.mget(...keys)).filter(Boolean).map(String) : [];
}
// Paid: the brief joins the requests to deliver. Once per order, whoever
// calls first (the webhook or the page asking for its status).
export async function markOrderPaid(redis, id, paymentId, now = Date.now()) {
  const order = asObject(await redis.get(`customorder:${id}`));
  if (!order) return null;
  const first = await redis.set(`customorder:paid:${id}`, paymentId || "1", { nx: true, ex: ORDER_TTL });
  if (!first) return asObject(await redis.get(`custom:req:${id}`));
  const label = order.kind === "brand" ? `Mon site : ${order.brand || "?"}${order.url ? ` (${order.url})` : ""}` : order.url;
  const entry = {
    id, email: order.email, url: label, notes: order.notes, kind: order.kind, brand: order.brand || "", images: order.images || 0,
    order: true, orderKey: order.key, status: "pending", createdAt: new Date(now).toISOString(),
    dueAt: new Date(now + CUSTOM_ORDER_HOURS * 3600 * 1000).toISOString(), payment: paymentId || "",
  };
  await redis.set(`custom:req:${id}`, entry);
  await redis.lpush(`custom:list:${order.email}`, id);
  await redis.zadd("custom:open", { score: now, member: id });
  await redis.set(`customorder:${id}`, { ...order, early: false, paidAt: entry.createdAt }, { ex: ORDER_TTL });
  if (order.early) await keepImages(redis, order);
  return entry;
}
