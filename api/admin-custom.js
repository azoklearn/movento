import { isAdminRequest } from "./_admin.js";
// Prompts made to order, seen from /admin: the requests waiting for their
// prompt, and the way to deliver one or to refuse it (api/_custom.js).
//
//   GET                                  { pending, recent, hours }
//   POST { action: "deliver", id, prompt, preview, free }   the prompt, shown to
//        the buyer on /sur-mesure; a lifetime request that does not come with the
//        access first shows `preview` (a link) and is opened by paying, unless `free`
//   POST { action: "refuse", id, reason }    why not; the request goes back to the buyer
//   POST { action: "images", id }            the pictures of an order (/prompt-sur-mesure)
//
// ADMIN_TOKEN-gated like the rest of /admin.
import { Redis } from "@upstash/redis";
import { adminCustomRequests, cleanSiteUrl, closeCustomRequest, orderImages } from "./_custom.js";
import { promptIncluded } from "../shared/prompt-pricing.js";
import { CUSTOM_ORDER_PRICE, CUSTOM_PROMPT_HOURS, methodNotAllowed, redisGetAccessRecord } from "./_shared.js";

// Whether this request is paid for after its preview: lifetime's, for who did
// not buy it with a prompt a month. (One made while the site offered it to
// everyone is marked `monthly`, whoever made it.)
const paidAfter = async (entry) => Boolean(entry && (entry.ask || entry.monthly) && !promptIncluded(await redisGetAccessRecord(entry.email)));

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return methodNotAllowed(res);
  res.setHeader("Cache-Control", "no-store");
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: "Non autorisé." });

  try {
    const redis = Redis.fromEnv();
    if (req.method === "POST") {
      const action = String(req.body?.action || "");
      const id = String(req.body?.id || "");
      if (!/^[A-Za-z0-9_-]{8,32}$/.test(id)) return res.status(400).json({ error: "Demande inconnue." });
      if (action === "images") {
        const entry = await redis.get(`custom:req:${id}`);
        return res.json({ images: await orderImages(redis, id, entry?.images || 6) });
      }
      if (action === "deliver") {
        const prompt = String(req.body?.prompt || "").trim();
        if (prompt.length < 200) return res.status(400).json({ error: "Colle le prompt entier (au moins 200 caractères)." });
        if (prompt.length > 200000) return res.status(400).json({ error: "Ce prompt est trop long (200 000 caractères au plus)." });
        const given = String(req.body?.preview || "").trim();
        const preview = given ? cleanSiteUrl(given) : "";
        if (given && !preview) return res.status(400).json({ error: "Le lien de l'aperçu n'est pas valide." });
        const entry = await redis.get(`custom:req:${id}`);
        const price = req.body?.free !== true && (await paidAfter(typeof entry === "string" ? JSON.parse(entry) : entry)) ? CUSTOM_ORDER_PRICE : 0;
        if (price && !preview) return res.status(400).json({ error: "Ajoute le lien de l'aperçu : c'est ce que le client regarde avant de payer." });
        if (!(await closeCustomRequest(redis, id, { prompt, preview, price }))) return res.status(409).json({ error: "Cette demande est déjà traitée." });
      } else if (action === "refuse") {
        const reason = String(req.body?.reason || "").trim().slice(0, 400);
        if (reason.length < 5) return res.status(400).json({ error: "Écris en une phrase pourquoi, le client la lira." });
        if (!(await closeCustomRequest(redis, id, { reason }))) return res.status(409).json({ error: "Cette demande est déjà traitée." });
      } else {
        return res.status(400).json({ error: "Action invalide." });
      }
    }
    const { pending, recent } = await adminCustomRequests(redis);
    return res.json({ pending: await Promise.all(pending.map(async (entry) => ({ ...entry, price: (await paidAfter(entry)) ? CUSTOM_ORDER_PRICE : 0 }))), recent, hours: CUSTOM_PROMPT_HOURS });
  } catch (error) {
    console.error("Admin custom prompts failed:", error);
    return res.status(500).json({ error: "Lecture des demandes impossible." });
  }
}
