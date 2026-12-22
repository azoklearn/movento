// Movento MCP: the prompt library inside Codex, Claude Code, Cursor and any
// other MCP client, for lifetime members who bought the option (149 €, paid
// once, MCP_PRICE).
//
// One endpoint, two kinds of request:
//
// 1. The MCP server itself (Streamable HTTP, stateless JSON-RPC over POST).
//    The member's client sends `Authorization: Bearer <key>`. Tools:
//      search_prompts   find prompts by words, category or tag (free)
//      get_prompt       the full text of one prompt (counted, see below)
//      list_categories  the categories and how many prompts each holds
//    A key opens nothing unless its email still holds lifetime access, the
//    option, and is not blocked from /admin. MCP_DAILY_PROMPTS different
//    prompts a day (Paris time): enough to work, too few to pull the whole
//    catalogue in one go. Every prompt read is logged for the email.
//
// 2. The account page (signed in as the email, api/_auth.js), with `action`:
//      status    what the email holds, and today's count
//      checkout  the Mollie payment for the option (lifetime members only)
//      key       a new key, shown once; the previous one stops working
//
//   mcp:owner:<email>    the payment that bought the option ("admin" if given)
//   mcp:key:<sha256>     email of a key (only the key's hash is stored)
//   mcp:keyof:<email>    the hash of the email's current key
//   mcp:day:<email>:<d>  set of the prompts read that day
//   mcp:log:<email>      the last 500 reads, "ISO date slug"
import { createHash, randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import { requireSession } from "./_auth.js";
import { STUDIO_PROMPT_CATALOG } from "../shared/studio-prompt-catalog.js";
import { MCP_DAILY_PROMPTS, MCP_PRICE } from "../shared/prompt-pricing.js";
import { customerAccessLevel, extractPrompt, fetchPromptMarkdown, methodNotAllowed, mollieApi, mollieReady, normalizeEmail, redisGetAccessRecord, redisIsBlocked } from "./_shared.js";

const redis = () => Redis.fromEnv();
const SITE = "https://movento.dev";
const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const sha = (value) => createHash("sha256").update(String(value)).digest("hex");
// Same as slugify in src/App.jsx: the address the gallery opens a prompt at.
const slugify = (value) => String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const fold = (value) => String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const seen = new Set();
const CATALOG = STUDIO_PROMPT_CATALOG
  .map((p) => ({ ...p, slug: slugify(p.title) }))
  .filter((p) => p.slug && !seen.has(p.slug) && seen.add(p.slug));
const BY_SLUG = new Map(CATALOG.map((p) => [p.slug, p]));
const parisDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

export async function ownsMcp(email) {
  try { return Boolean(await redis().get(`mcp:owner:${email}`)); } catch { return false; }
}
// Whether this email may use the server right now: lifetime, the option, not
// blocked. A team member's access is the owner's, not theirs: left out.
async function entitled(email) {
  if (!email) return false;
  const [record, level, owned, blocked] = await Promise.all([redisGetAccessRecord(email), customerAccessLevel(email), ownsMcp(email), redisIsBlocked(email)]);
  return record?.kind === "lifetime" && level === "full" && owned && !blocked;
}
async function emailOfKey(req) {
  const header = String(req.headers.authorization || req.headers["x-movento-key"] || "");
  const key = header.replace(/^Bearer\s+/i, "").trim();
  if (!/^mv_[A-Za-z0-9_-]{30,80}$/.test(key)) return "";
  try { return normalizeEmail(await redis().get(`mcp:key:${sha(key)}`)); } catch { return ""; }
}

// ---------------------------------------------------------------------------
// The tools
const TOOLS = [
  {
    name: "search_prompts",
    title: "Search Movento prompts",
    description: "Search the Movento library of premium website prompts (animated, 3D, scroll-driven sites, landing pages, e-commerce, portfolios…). Returns matching prompts with their slug, category, tags and a preview link. Searching is free; use get_prompt with a slug to read a full prompt.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to look for in the title, category or tags, e.g. \"3d bottle\", \"restaurant scroll\", \"portfolio\". Leave empty to list the newest prompts." },
        category: { type: "string", description: "Only this category (see list_categories), e.g. \"E-commerce\"." },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "How many results, 10 by default." },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_prompt",
    title: "Get a Movento prompt",
    description: `The full text of one Movento prompt, ready to build the site it describes. Counted: ${MCP_DAILY_PROMPTS} different prompts a day per member (reading the same prompt again the same day is free).`,
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "The prompt's slug, from search_prompts." } },
      required: ["slug"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_categories",
    title: "List Movento categories",
    description: "The categories of the Movento library and how many prompts each holds.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
];

const text = (value, isError = false) => ({ content: [{ type: "text", text: value }], ...(isError ? { isError: true } : {}) });
const line = (p) => `- ${p.title} · ${p.category}\n  slug: ${p.slug}${p.tags?.length ? `\n  tags: ${p.tags.join(", ")}` : ""}\n  page: ${SITE}/prompt/${p.slug}${p.preview ? `\n  preview: ${p.preview}` : ""}`;

function searchPrompts({ query = "", category = "", limit = 10 } = {}) {
  const words = fold(query).split(/[^a-z0-9.]+/).filter(Boolean);
  const cat = fold(category).trim();
  const n = Math.max(1, Math.min(25, Number(limit) || 10));
  const scored = CATALOG
    .filter((p) => !cat || fold(p.category) === cat)
    .map((p, i) => {
      const title = fold(p.title), tags = fold((p.tags || []).join(" ")), kind = fold(p.category);
      const score = words.reduce((s, w) => s + (title.includes(w) ? 3 : 0) + (tags.includes(w) ? 2 : 0) + (kind.includes(w) ? 1 : 0), 0);
      return { p, i, score, all: words.every((w) => title.includes(w) || tags.includes(w) || kind.includes(w)) };
    })
    .filter((x) => !words.length || x.score > 0)
    .sort((a, b) => Number(b.all) - Number(a.all) || b.score - a.score || a.i - b.i)
    .slice(0, n);
  if (!scored.length) return text(`No prompt matches "${query}". Try other words, or list_categories.`);
  return text(`${scored.length} prompt${scored.length > 1 ? "s" : ""}${words.length ? ` for "${query}"` : " (newest first)"}:\n\n${scored.map((x) => line(x.p)).join("\n\n")}\n\nRead one with get_prompt and its slug.`);
}

function listCategories() {
  const counts = new Map();
  for (const p of CATALOG) counts.set(p.category, (counts.get(p.category) || 0) + 1);
  return text(`${CATALOG.length} prompts in ${counts.size} categories:\n${[...counts].sort((a, b) => b[1] - a[1]).map(([c, n]) => `- ${c}: ${n}`).join("\n")}`);
}

async function getPrompt(email, { slug = "" } = {}) {
  const p = BY_SLUG.get(slugify(slug));
  if (!p) return text(`No prompt has the slug "${slug}". Find it with search_prompts.`, true);
  const r = redis();
  const dayKey = `mcp:day:${email}:${parisDay()}`;
  const already = await r.sismember(dayKey, p.slug).catch(() => 0);
  if (!already) {
    const used = await r.scard(dayKey).catch(() => 0);
    if (used >= MCP_DAILY_PROMPTS) return text(`Daily limit reached: ${MCP_DAILY_PROMPTS} different prompts a day. Prompts already read today can be read again; the count starts over at midnight (Paris time).`, true);
  }
  const md = await fetchPromptMarkdown(p.file).catch(() => null);
  if (!md) return text("This prompt could not be loaded right now. Try again in a moment.", true);
  if (!already) {
    await r.sadd(dayKey, p.slug).catch(() => {});
    await r.expire(dayKey, 3 * 86400).catch(() => {});
  }
  await r.lpush(`mcp:log:${email}`, `${new Date().toISOString()} ${p.slug}`).catch(() => {});
  await r.ltrim(`mcp:log:${email}`, 0, 499).catch(() => {});
  const used = await r.scard(dayKey).catch(() => 0);
  return text(`# ${p.title}\nCategory: ${p.category}${p.tags?.length ? ` · Tags: ${p.tags.join(", ")}` : ""}\nPage: ${SITE}/prompt/${p.slug}\n(${used}/${MCP_DAILY_PROMPTS} prompts read today)\n\nBuild the website exactly as this prompt describes. Licence: use it for your own and your clients' sites; do not share or resell the prompt itself.\n\n---\n\n${extractPrompt(md)}`);
}

// ---------------------------------------------------------------------------
// JSON-RPC
async function rpc(message, req, keyEmail) {
  const { id, method, params } = message || {};
  const reply = (result) => ({ jsonrpc: "2.0", id, result });
  const fail = (code, msg) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message: msg } });
  if (!message || message.jsonrpc !== "2.0" || typeof method !== "string") return fail(-32600, "Invalid request");
  // Notifications (no id) get no answer.
  if (id === undefined || id === null) return null;
  if (method === "initialize") {
    const asked = String(params?.protocolVersion || "");
    return reply({
      protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "movento", title: "Movento", version: "1.0.0" },
      instructions: "Movento's library of premium website prompts. search_prompts to find one, get_prompt to read it, then build the site it describes.",
    });
  }
  if (method === "ping") return reply({});
  if (method === "tools/list") return reply({ tools: TOOLS });
  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};
    if (!TOOLS.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
    if (!keyEmail) return reply(text("Invalid or missing Movento key. Create yours on https://movento.dev/account (Movento MCP option) and send it as \"Authorization: Bearer <key>\".", true));
    if (!(await entitled(keyEmail))) return reply(text("This key's access is not active: the Movento MCP option needs lifetime access. See https://movento.dev/account.", true));
    if (name === "search_prompts") return reply(searchPrompts(args));
    if (name === "list_categories") return reply(listCategories());
    return reply(await getPrompt(keyEmail, args));
  }
  return fail(-32601, `Method not found: ${method}`);
}

async function mcp(req, res) {
  const body = req.body;
  const keyEmail = await emailOfKey(req);
  const batch = Array.isArray(body);
  const answers = (await Promise.all((batch ? body : [body]).map((m) => rpc(m, req, keyEmail)))).filter(Boolean);
  if (!answers.length) return res.status(202).end();
  res.setHeader("Content-Type", "application/json");
  return res.status(200).json(batch ? answers : answers[0]);
}

// ---------------------------------------------------------------------------
// The account page
async function account(req, res) {
  const email = normalizeEmail(req.body?.email);
  const action = String(req.body?.action || "");
  if (!email) return res.status(400).json({ error: "Email requis.", errorEn: "Email required." });
  if (!(await requireSession(req, res, email))) return undefined;
  const record = await redisGetAccessRecord(email);
  const lifetime = record?.kind === "lifetime";
  const owned = await ownsMcp(email);

  if (action === "status") {
    const r = redis();
    const [hasKey, usedToday] = await Promise.all([r.get(`mcp:keyof:${email}`).catch(() => null), r.scard(`mcp:day:${email}:${parisDay()}`).catch(() => 0)]);
    return res.json({ lifetime, owned, hasKey: Boolean(hasKey), usedToday, limit: MCP_DAILY_PROMPTS, price: MCP_PRICE, endpoint: `${SITE}/api/mcp` });
  }
  if (action === "key") {
    if (!owned || !(await entitled(email))) return res.status(403).json({ error: "L'option Movento MCP n'est pas active sur cet email.", errorEn: "The Movento MCP option is not active on this email." });
    const r = redis();
    const key = `mv_${randomBytes(30).toString("base64url")}`;
    const previous = await r.get(`mcp:keyof:${email}`).catch(() => null);
    if (previous) await r.del(`mcp:key:${previous}`).catch(() => {});
    await r.set(`mcp:key:${sha(key)}`, email);
    await r.set(`mcp:keyof:${email}`, sha(key));
    return res.json({ key, endpoint: `${SITE}/api/mcp` });
  }
  if (action === "checkout") {
    if (!lifetime || (await customerAccessLevel(email)) !== "full") return res.status(403).json({ error: "L'option Movento MCP est réservée à l'accès à vie.", errorEn: "The Movento MCP option is for lifetime members." });
    if (owned) return res.status(409).json({ error: "Tu as déjà l'option Movento MCP.", errorEn: "You already have the Movento MCP option." });
    if (!mollieReady()) return res.status(503).json({ error: "Le paiement est indisponible pour le moment.", errorEn: "Payment is unavailable right now." });
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const site = `https://${host}`;
    try {
      let customerId = String((await redis().get(`mollie:customer:${email}`).catch(() => "")) || record?.customerId || "");
      if (!/^cst_[A-Za-z0-9]+$/.test(customerId)) customerId = (await mollieApi("/customers", { method: "POST", body: { email, metadata: { source: "movento.dev" } } })).id;
      const claim = randomBytes(18).toString("base64url");
      const back = `${site}/account?email=${encodeURIComponent(email)}`;
      const payment = await mollieApi("/payments", {
        method: "POST",
        body: {
          amount: { currency: "EUR", value: MCP_PRICE.toFixed(2) },
          description: "Movento — Option MCP (Codex, Claude, Cursor)",
          customerId,
          sequenceType: "oneoff",
          redirectUrl: `${back}&paid=${claim}#mcp`,
          cancelUrl: `${back}#mcp`,
          webhookUrl: `${site}/api/mollie-webhook`,
          locale: "fr_FR",
          metadata: { plan: "mcp", claim, email },
        },
      });
      await redis().set(`mollie:claim:${claim}`, { paymentId: payment.id, plan: "mcp" }, { ex: 60 * 86400 });
      const checkoutUrl = payment?._links?.checkout?.href;
      if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
      return res.json({ checkoutUrl });
    } catch (error) {
      console.error("MCP checkout failed:", error);
      return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant.", errorEn: "The payment could not start. Try again in a moment." });
    }
  }
  return res.status(400).json({ error: "Action inconnue.", errorEn: "Unknown action." });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "authorization, content-type, mcp-protocol-version, mcp-session-id, accept");
    return res.status(204).end();
  }
  // No server-sent stream: every answer comes back in the POST's response.
  if (req.method !== "POST") return methodNotAllowed(res);
  const body = req.body;
  if (Array.isArray(body) || body?.jsonrpc) return mcp(req, res);
  return account(req, res);
}
