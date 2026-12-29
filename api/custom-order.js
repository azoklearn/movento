// A prompt made to order, bought on its own by anyone (the page
// /prompt-sur-mesure): the buyer describes the site (one that inspires them,
// or their own brand), adds pictures, pays CUSTOM_ORDER_PRICE on Mollie, and
// the prompt, written by hand, is delivered on a private link within
// CUSTOM_ORDER_HOURS. Storage in api/_custom.js.
//
//   POST { action: "draft", email, kind, url, brand, notes }   → { order, key }
//                 + order, key, images                          the same draft, changed
//   POST { action: "image", order, key, n, data }               one picture (data URL, ≤ 900 kB)
//   POST { action: "checkout", order, key, visitor?, ref? }     → { checkoutUrl }
//                 + wallet: true                                → { token, claim, total } (Apple Pay)
//   POST { action: "status", order, key, wallet }                       → the request, once paid
import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import { ORDER_MAX_IMAGES, cleanSiteUrl, createOrderDraft, markOrderPaid, publicRequest, readOrder, saveOrder, saveOrderImage, updateOrderDraft } from "./_custom.js";
import { claimEntry, currencyOf, openSession, walletCustomer } from "./_order.js";
import { tooMany } from "./_paypage.js";
import { recordRefCheckout } from "./_refs.js";
import { CUSTOM_ORDER_HOURS, CUSTOM_ORDER_PRICE, amountIn, methodNotAllowed, mollieApi, openPayment, mollieReady, normalizeEmail } from "./_shared.js";

const looksLikeEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  res.setHeader("Cache-Control", "no-store");
  const body = req.body || {};
  const action = String(body.action || "");
  try {
    const redis = Redis.fromEnv();

    if (action === "draft") {
      const email = normalizeEmail(body.email);
      if (!looksLikeEmail(email)) return res.status(400).json({ error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });
      const kind = body.kind === "brand" ? "brand" : "inspiration";
      const url = body.url ? cleanSiteUrl(body.url) : "";
      if (kind === "inspiration" && !url) return res.status(400).json({ error: "Donne l'adresse du site qui t'inspire (ex. exemple.com).", errorEn: "Give the address of the site that inspires you (e.g. example.com)." });
      if (body.url && !url) return res.status(400).json({ error: "Cette adresse de site n'est pas valide.", errorEn: "This site address is not valid." });
      const brand = String(body.brand || "").trim().slice(0, 120);
      if (kind === "brand" && brand.length < 2) return res.status(400).json({ error: "Donne le nom de ta marque.", errorEn: "Give your brand's name." });
      const notes = String(body.notes || "").trim().slice(0, 4000);
      if (notes.length < 15) return res.status(400).json({ error: "Décris en quelques phrases ce que tu veux (au moins 15 caractères).", errorEn: "Describe what you want in a few sentences (15 characters at least)." });
      // Changed since it was first kept (the Apple Pay button keeps it early).
      if (body.order) {
        const known = await readOrder(redis, body.order);
        if (!known || String(body.key || "") !== known.key) return res.status(404).json({ error: "Commande introuvable.", errorEn: "Order not found." });
        if (known.paidAt) return res.status(409).json({ error: "Cette commande est déjà payée.", errorEn: "This order is already paid.", paid: true });
        await updateOrderDraft(redis, known, { email, kind, url, brand, notes, images: body.images, early: body.early === true });
        return res.json({ order: known.id, key: known.key });
      }
      const draft = await createOrderDraft(redis, { email, kind, url, brand, notes, early: body.early === true });
      return res.json({ order: draft.id, key: draft.key });
    }

    const order = await readOrder(redis, body.order);
    if (!order || String(body.key || "") !== order.key) return res.status(404).json({ error: "Commande introuvable.", errorEn: "Order not found." });

    if (action === "image") {
      if (order.paidAt) return res.status(409).json({ error: "Cette commande est déjà payée." });
      const n = Number(body.n);
      const data = String(body.data || "");
      if (!Number.isInteger(n) || n < 0 || n >= ORDER_MAX_IMAGES) return res.status(400).json({ error: `${ORDER_MAX_IMAGES} images au plus.`, errorEn: `${ORDER_MAX_IMAGES} pictures at most.` });
      if (!IMAGE_RE.test(data) || data.length > 900_000) return res.status(400).json({ error: "Image trop lourde ou dans un format non pris en charge.", errorEn: "Picture too large or in an unsupported format." });
      await saveOrderImage(redis, order, n, data);
      return res.json({ ok: true });
    }

    if (action === "checkout") {
      if (order.paidAt) return res.status(409).json({ error: "Cette commande est déjà payée.", paid: true });
      if (!mollieReady()) return res.status(503).json({ error: "Le paiement est indisponible pour le moment.", errorEn: "Payment is unavailable right now." });
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const site = `https://${host}`;
      const claim = randomBytes(18).toString("base64url");
      const ref = /^[a-z0-9_-]{1,64}$/i.test(String(body.ref || "")) ? String(body.ref).toLowerCase() : "";
      const description = `Movento — ${body.lang === "en" ? "Prompt made to order" : "Prompt sur mesure"} (${order.kind === "brand" ? order.brand : new URL(order.url).hostname})`.slice(0, 250);
      const redirectUrl = `${site}/prompt-sur-mesure?order=${order.id}&k=${order.key}`;
      const metadata = { plan: "custom_order", order: order.id, email: order.email, claim, ...(ref ? { ref } : {}), ...(/^[A-Za-z0-9_-]{16,40}$/.test(String(body.visitor || "")) ? { visitor: String(body.visitor) } : {}) };
      if (body.wallet === true) {
        if (await tooMany(req, "wallet")) return res.status(429).json({ tooMany: true, error: "Trop d'essais ici.", errorEn: "Too many tries here." });
        const session = await openSession(req, { claim, plan: "custom_order", amount: amountIn(CUSTOM_ORDER_PRICE, currencyOf(req)), description, customerId: await walletCustomer(body.visitor), sequenceType: "oneoff", redirectUrl: `${redirectUrl}&pay=wallet`, metadata });
        await saveOrder(redis, { ...order, claim });
        return res.json(session);
      }
      const payment = await openPayment(body.currency, (currency) => ({
        amount: amountIn(CUSTOM_ORDER_PRICE, currency),
        description,
        redirectUrl,
        cancelUrl: `${site}/prompt-sur-mesure?order=${order.id}&k=${order.key}&left=1`,
        webhookUrl: `${site}/api/mollie-webhook`,
        locale: body.lang === "en" ? "en_US" : "fr_FR",
        metadata,
      }));
      await saveOrder(redis, { ...order, payment: payment.id });
      await recordRefCheckout(ref, body.visitor);
      const checkoutUrl = payment?._links?.checkout?.href;
      if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
      return res.json({ checkoutUrl });
    }

    if (action === "status") {
      let entry = order.paidAt ? await redis.get(`custom:req:${order.id}`) : null;
      // Back from Mollie before its webhook: asked of Mollie directly.
      if (!entry && (order.payment || order.claim)) {
        try {
          // On Mollie's page, with Apple Pay, or one after the other.
          const apple = order.claim ? (await claimEntry(order.claim))?.paymentId : "";
          const ids = [order.payment, apple].filter(Boolean);
          const payments = (await Promise.all(ids.map((id) => mollieApi(`/payments/${encodeURIComponent(id)}`)))).filter((p) => p.metadata?.order === order.id);
          const paid = payments.find((p) => p.status === "paid");
          const over = payments.filter((p) => ["failed", "canceled", "expired"].includes(p.status));
          if (paid) entry = await markOrderPaid(redis, order.id, paid.id);
          // Just paid with Apple Pay (`wallet`), and not there yet: not a failure.
          else if (over.length && over.length === payments.length && (apple || body.wallet !== true)) return res.json({ paid: false, failed: over.at(-1).status, hours: CUSTOM_ORDER_HOURS });
        } catch (error) {
          console.error("Custom order status check failed:", error);
        }
      }
      if (typeof entry === "string") { try { entry = JSON.parse(entry); } catch { entry = null; } }
      return res.json(entry ? { paid: true, request: publicRequest(entry), hours: CUSTOM_ORDER_HOURS } : { paid: false, hours: CUSTOM_ORDER_HOURS, kind: order.kind, url: order.url, brand: order.brand });
    }

    return res.status(400).json({ error: "Action inconnue." });
  } catch (error) {
    console.error("Custom order failed:", error);
    return res.status(500).json({ error: "Un souci est survenu. Réessaie dans un instant.", errorEn: "Something went wrong. Try again in a moment." });
  }
}
