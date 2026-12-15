import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import { DOWNSELL, EMAIL_DEAL_HOURS, downsellPrice, methodNotAllowed, normalizeEmail, notifyTelegram } from "./_shared.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);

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
    // EMAIL_DEAL_HOURS on the month and lifetime, at the DOWNSELL reduction.
    // api/mollie-checkout.js reads it back, with this email, at the payment.
    const discount = req.body?.source === "discount";
    let deal = null;
    if (discount) {
      const token = randomBytes(24).toString("base64url");
      const until = Date.now() + EMAIL_DEAL_HOURS * 3600 * 1000;
      await redis.set(`mollie:emaildeal:${token}`, { email, until }, { ex: EMAIL_DEAL_HOURS * 3600 });
      const off = Object.fromEntries(["m1", "lifetime"].map((p) => [p, { off: DOWNSELL[p], price: downsellPrice(p) }]));
      deal = { token, until, email, off };
    }

    // Store lead with metadata (only set if not already exists to preserve first-seen date)
    const existing = await redis.get(`lead:${email}`);
    if (!existing) {
      await redis.set(`lead:${email}`, {
        email,
        registeredAt: new Date().toISOString(),
        source: discount ? "discount" : "free_prompt",
        prompt,
        ref,
      });
      // Also add to a sorted set for easy listing by date
      await redis.zadd("leads", { score: Date.now(), member: email });

      // Only the first sighting is worth a ping — a returning visitor copying a
      // second free prompt is not news. Total is read after the insert, so the
      // notification carries the new running count.
      const total = await redis.zcard("leads").catch(() => null);
      const lines = [`${discount ? "🎁 Email contre réduction" : "🆕 Nouvel email"} — ${email}`];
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
