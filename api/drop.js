// The X drops (shared/drops.js): what the unlock page shows, and the prompt
// itself once the visitor has pasted a post link and left an email.
//
//   GET  /api/drop?slug=salterne          → { title, blurb, preview, live, handle }, counts a view
//   POST /api/drop { slug, post, email, consent } → { prompt }
//   POST /api/drop { slug, from: "exit", email, consent, ref } → { prompt }
//        the same prompt, from the site's exit window (src/App.jsx ExitOffer):
//        no post to paste, and the lead says so (source "exit-prompt").
//
// The email joins the leads (source "x-drop"), with the visitor's answer to
// the offers checkbox: only a ticked box counts as consent, and a later
// unticked visit never takes an earlier yes away.
import { Redis } from "@upstash/redis";
import { DROP_HANDLE, DROPS, dropPostPattern } from "../shared/drops.js";
import { recordRefEmail } from "./_refs.js";
import { extractPrompt, fetchPromptMarkdown, methodNotAllowed, normalizeEmail, notifyTelegram } from "./_shared.js";

const looksLikeEmail = (email) => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const slug = String(req.query?.slug || req.body?.slug || "").toLowerCase();
  const drop = Object.hasOwn(DROPS, slug) ? DROPS[slug] : null;
  if (!drop) return res.status(404).json({ error: "This drop does not exist." });

  if (req.method === "GET") {
    try { await Redis.fromEnv().hincrby(`drop:${slug}`, "views", 1); } catch { /* the page works without the count */ }
    return res.json({ title: drop.title, blurb: drop.blurb, preview: drop.preview, live: drop.live, handle: DROP_HANDLE });
  }
  if (req.method !== "POST") return methodNotAllowed(res);

  const post = String(req.body?.post || "").trim();
  const email = normalizeEmail(req.body?.email);
  const consent = req.body?.consent === true;
  const fromExit = req.body?.from === "exit";
  const ref = fromExit && typeof req.body?.ref === "string" ? req.body.ref.slice(0, 60) : null;
  if (!fromExit && !dropPostPattern().test(post)) return res.status(400).json({ error: `Paste a link to one of @${DROP_HANDLE}'s posts.` });
  if (!email || !looksLikeEmail(email)) return res.status(400).json({ error: "Enter a valid email." });

  const md = await fetchPromptMarkdown(drop.file).catch(() => null);
  if (!md) return res.status(503).json({ error: "The prompt could not be loaded. Try again in a moment." });

  try {
    const redis = Redis.fromEnv();
    const key = `lead:${email}`;
    const existing = await redis.get(key);
    const now = new Date().toISOString();
    if (!existing) {
      if (ref) await recordRefEmail(ref, email);
      await redis.set(key, { email, registeredAt: now, source: fromExit ? "exit-prompt" : "x-drop", drop: slug, ...(fromExit ? { prompt: drop.title, ref } : { post }), offersConsent: consent, ...(consent ? { consentAt: now } : {}) });
      await redis.zadd("leads", { score: Date.now(), member: email });
    } else if (consent && existing.offersConsent !== true) {
      await redis.set(key, { ...existing, offersConsent: true, consentAt: now, drop: existing.drop || slug });
    }
    // Counted apart: the exit window has no page view of its own here.
    const unlocks = await redis.hincrby(`drop:${slug}`, fromExit ? "exit-unlocks" : "unlocks", 1);
    if (consent) await redis.hincrby(`drop:${slug}`, fromExit ? "exit-consents" : "consents", 1);
    const views = Number(await redis.hget(`drop:${slug}`, "views").catch(() => 0)) || 0;
    await notifyTelegram([
      fromExit ? `🎁 Prompt gratuit pris en sortant, « ${drop.title} » — ${email}` : `🎁 Drop X « ${drop.title} » débloqué — ${email}`,
      `Offres : ${consent ? "oui ✅" : "non"}${existing ? " · déjà connu" : ""}`,
      fromExit ? "" : `Post : ${post}`,
      fromExit ? `Total : ${unlocks}` : `Total : ${unlocks} déblocages / ${views} visites`,
    ].filter(Boolean).join("\n")).catch(() => {});
  } catch (error) {
    // The visitor still gets the prompt: the lead is what is lost, not the drop.
    console.error("Drop lead failed:", error);
  }

  return res.json({ prompt: extractPrompt(md), title: drop.title, live: drop.live });
}
