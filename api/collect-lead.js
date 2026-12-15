import { randomBytes, randomInt } from "node:crypto";
import { Redis } from "@upstash/redis";
import { EMAIL_DEAL_MINUTES, MOLLIE_PRICES, methodNotAllowed, normalizeEmail, notifyTelegram } from "./_shared.js";
import { WHEEL_SLICES } from "../shared/prompt-pricing.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);

  // The welcome wheel's spin: drawn here, never in the page, with each slice's
  // share of the wheel as its chance (WHEEL_SLICES). Kept two hours for the
  // email that claims it.
  if (req.body?.action === "spin") {
    try {
      let roll = randomInt(0, 1_000_000) / 1_000_000;
      let slice = WHEEL_SLICES.length - 1;
      for (let i = 0; i < WHEEL_SLICES.length; i++) { if (roll < WHEEL_SLICES[i].share) { slice = i; break; } roll -= WHEEL_SLICES[i].share; }
      const spin = randomBytes(18).toString("base64url");
      const off = WHEEL_SLICES[slice].off;
      await Redis.fromEnv().set(`wheel:spin:${spin}`, { slice, off }, { ex: 2 * 3600 });
      return res.json({ spin, slice, off });
    } catch (error) {
      console.error("Wheel spin failed:", error);
      return res.status(503).json({ error: "La roue est indisponible pour le moment.", errorEn: "The wheel is unavailable right now." });
    }
  }

  const email = normalizeEmail(req.body?.email);
  if (!email) {
    return res.status(400).json({ error: "Email requis." });
  }

  try {
    const redis = Redis.fromEnv();

    // Which prompt they were after, and where they came from: the live view at
    // /admin is a lot more useful with it than with a bare address.
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.slice(0, 120) : null;
    const ref = typeof req.body?.ref === "string" ? req.body.ref.slice(0, 60) : null;
    // The email for a discount (src/App.jsx EmailDealPopup): a ticket good for
    // EMAIL_DEAL_MINUTES on the month and lifetime.
    // api/mollie-checkout.js reads it back, with this email, at the payment.
    // The wheel's prize, claimed with the email: one prize per email (a second
    // spin keeps the first prize), good for EMAIL_DEAL_MINUTES on the month and
    // lifetime. api/mollie-checkout.js reads the ticket back at the payment.
    const discount = req.body?.source === "discount";
    let deal = null;
    if (discount) {
      const won = /^[A-Za-z0-9_-]{24}$/.test(String(req.body?.spin || "")) ? await redis.get(`wheel:spin:${req.body.spin}`) : null;
      const before = await redis.get(`wheel:email:${email}`);
      const off = Number(before?.off) || Number(won?.off) || 0;
      if (!off) return res.status(409).json({ error: "Lance d'abord la roue.", errorEn: "Spin the wheel first." });
      // The minutes run from the first claim of this email: claiming again
      // does not start them over.
      const first = Number(before?.at) || Date.now();
      if (Date.now() >= first + EMAIL_DEAL_MINUTES * 60 * 1000) return res.status(409).json({ error: "Ton gain de la roue a expiré.", errorEn: "Your wheel prize has expired.", expired: true });
      if (!before) await redis.set(`wheel:email:${email}`, { off, at: first });
      if (won) await redis.del(`wheel:spin:${req.body.spin}`);
      const token = randomBytes(24).toString("base64url");
      const until = first + EMAIL_DEAL_MINUTES * 60 * 1000;
      // Kept a little past its end, for a checkout started in the last seconds.
      await redis.set(`mollie:emaildeal:${token}`, { email, until, off }, { ex: EMAIL_DEAL_MINUTES * 60 + 120 });
      const prices = Object.fromEntries(["m1", "lifetime"].map((p) => [p, Number((Number(MOLLIE_PRICES[p]) - off).toFixed(2))]));
      deal = { token, until, email, off, prices, kept: Boolean(before) };
    }

    // Store lead with metadata (only set if not already exists to preserve first-seen date)
    const existing = await redis.get(`lead:${email}`);
    if (existing && deal && !existing.wheelOff) await redis.set(`lead:${email}`, { ...existing, source: "discount", wheelOff: deal.off });
    if (!existing) {
      await redis.set(`lead:${email}`, {
        email,
        registeredAt: new Date().toISOString(),
        source: discount ? "discount" : "free_prompt",
        ...(deal ? { wheelOff: deal.off } : {}),
        prompt,
        ref,
      });
      // Also add to a sorted set for easy listing by date
      await redis.zadd("leads", { score: Date.now(), member: email });

      // Only the first sighting is worth a ping — a returning visitor copying a
      // second free prompt is not news. Total is read after the insert, so the
      // notification carries the new running count.
      const total = await redis.zcard("leads").catch(() => null);
      const lines = [`${discount ? `🎡 Roue (−${deal?.off} €)` : "🆕 Nouvel email"} — ${email}`];
      if (prompt) lines.push(`Prompt : ${prompt}`);
      if (ref) lines.push(`Via : ${ref}`);
      if (total) lines.push(`Total : ${total}`);
      await notifyTelegram(lines.join("\n"));
    }

    return res.json({ ok: true, ...(deal ? { deal } : {}) });
  } catch (error) {
    console.error("Lead collection failed:", error);
    // Don't block the user if Redis fails
    return res.json({ ok: true });
  }
}
