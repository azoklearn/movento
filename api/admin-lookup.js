import { isAdminRequest } from "./_admin.js";
import {
  customerHasWhopAccess,
  findGumroadSubscriber,
  findWhopMembership,
  isAdminAuthorized,
  membershipPlanKind,
  MOLLIE_ADDONS,
  normalizeEmail,
  parseAddons,
  redisClearAccess,
  redisClearAddons,
  redisGetAccessRecord,
  redisGetAddons,
  teamOwnerFor,
  redisGetOwnedPrompts,
  redisGetPromptCredits,
  redisGrantAddons,
  redisIsBlocked,
  redisSetAccess,
  redisUnblockEmail,
  whopConfigured,
} from "./_shared.js";
import { clearPassword, hasPassword } from "./_auth.js";
import { clearSaasPlan, effectivePlan, getSaasAccount, setSaasPlan } from "./_saas.js";
import { PAID_PLANS } from "../shared/saas-config.js";
import { note } from "./_journey.js";

// What an admin may grant: the two plans on sale, and lifetime for a gift.
const GRANT_PLANS = new Set(["m1", "m3", "m12", "lifetime"]);

async function buildLookup(email) {
  const [redisRecord, owned, credits, hasAccess, blocked, addons, teamOwner, passwordSet, studio] = await Promise.all([
    redisGetAccessRecord(email),
    redisGetOwnedPrompts(email),
    redisGetPromptCredits(email),
    customerHasWhopAccess(email),
    redisIsBlocked(email),
    redisGetAddons(email),
    teamOwnerFor(email),
    hasPassword(email).catch(() => false),
    getSaasAccount(email).catch(() => null),
  ]);

  let membership = null;
  let whopError = null;
  if (whopConfigured()) {
    try {
      membership = await findWhopMembership(email);
    } catch (error) {
      whopError = error.message;
    }
  }

  const membershipKind = membership ? membershipPlanKind(membership) : null;

  // Gumroad's own answer, so a buyer the site has no record for can be told
  // apart from someone who never paid. Null when GUMROAD_ACCESS_TOKEN is unset.
  const gumroad = await findGumroadSubscriber(email).catch(() => null);

  // The one-line answer to "how does he have access without paying" — every
  // other field here is what backs this up.
  let reason = "none";
  // Reported ahead of everything else because it overrides everything else:
  // customerHasWhopAccess refuses a blocked email whatever the records below say.
  if (blocked) reason = "blocked";
  else if (redisRecord) reason = "redis_grant";
  else if (membership?.status === "trialing") reason = "whop_free_trial";
  else if (membership && membershipKind !== "pack") reason = "whop_membership";
  else if (credits > 0 || owned.length > 0) reason = "pack_only";

  return {
    email,
    hasAccess,
    blocked,
    reason,
    // Whether the address has set its password (api/_auth.js).
    passwordSet,
    // The Studio plan: what it is on now, and whether it was given here.
    studio: {
      plan: effectivePlan(studio).id,
      until: studio?.until || null,
      granted: Boolean(studio?.adminGrant),
    },
    redis: redisRecord
      ? {
          plan: redisRecord.plan || null,
          kind: redisRecord.kind || null,
          type: redisRecord.type || null,
          status: redisRecord.status || null,
          membershipId: redisRecord.membershipId || null,
          provider: redisRecord.provider || null,
          grantedAt: redisRecord.grantedAt || null,
        }
      : null,
    gumroad: {
      configured: Boolean(process.env.GUMROAD_ACCESS_TOKEN),
      found: Boolean(gumroad),
      kind: gumroad?.kind || null,
      status: gumroad?.status || null,
    },
    packCredits: credits,
    ownedPrompts: owned,
    // Bought with the access (kit, team), and whose agency licence this
    // address is on, if any.
    addons,
    teamOwner,
    whop: {
      configured: whopConfigured(),
      error: whopError,
      found: Boolean(membership),
      id: membership?.id || null,
      status: membership?.status || null,
      planId: membership?.plan?.id || membership?.plan_id || null,
      planKind: membershipKind,
      product: membership?.product?.title || null,
      renewalPeriodEnd: membership?.renewal_period_end || null,
      cancelAtPeriodEnd: Boolean(membership?.cancel_at_period_end),
    },
    // No secret configured means the webhook accepts unsigned requests — worth
    // seeing on every lookup, not just this one.
    webhookSecretConfigured: Boolean(process.env.WHOP_WEBHOOK_SECRET),
  };
}

// GET  — answers "why does this email have access", by reading every source
// customerHasWhopAccess itself reads: the Redis grant written by the webhook,
// then the live Whop membership.
//
// POST { email, action } — "revoke" (the default), "grant" or "reset-password".
//
// revoke only ever deletes our own records (access:{email} and the options in
// addons:{email}); it never touches Whop. A live Whop membership (a trial included) re-grants itself through the
// very fallback this endpoint reads from, the next time that email is checked
// — so revoking here is the fix for a stray Redis record, not a substitute for
// canceling the membership on Whop when one exists.
//
// grant writes the record a purchase writes, on the plan given in `plan`:
// "m1" (monthly, the default), "m3" (3 months), "m12" (annual) or "lifetime". The holder gets
// the catalogue and the bonus ebook — a Gumroad buyer whose sale did not reach
// the site, a gift, a tester. A monthly or annual grant is recorded as a
// Gumroad subscription, which is where those plans are sold, so "My
// subscription" sends the holder to Gumroad to manage it. It also lifts a block on that
// email: blocks are checked before anything else, so granting to a blocked
// address would otherwise write a record that changes nothing.
//
// A lifetime grant may carry `addons` (["kit", "team", "leads"]): the options
// sold with lifetime at checkout, given the same way a purchase records them.
// They are only sold with lifetime, so they are only given with it. Revoking
// takes them back along with the access.
//
// The response after a POST is a fresh lookup, so the caller sees immediately
// what the account looks like now.
//
// Both ADMIN_TOKEN-gated like /api/leads — this hands out, and can end, a
// customer's access.
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");

  if (!(await isAdminRequest(req))) {
    return res.status(401).json({ error: "Non autorisé." });
  }

  const email = normalizeEmail(req.method === "GET" ? req.query?.email : req.body?.email);
  if (!email) {
    return res.status(400).json({ error: "Email requis." });
  }

  const action = req.method === "POST" ? String(req.body?.action || "revoke") : null;
  if (action && !["revoke", "grant", "reset-password", "studio-grant", "studio-revoke"].includes(action)) {
    return res.status(400).json({ error: "Action invalide." });
  }

  const grantPlan = action === "grant" ? String(req.body?.plan || "m1") : null;
  if (grantPlan && !GRANT_PLANS.has(grantPlan)) {
    return res.status(400).json({ error: "Offre invalide." });
  }

  // Named add-ons must all exist: a typo silently dropped would be a gift the
  // admin believes was made.
  const rawAddons = action === "grant" && Array.isArray(req.body?.addons) ? req.body.addons.map(String) : [];
  const grantAddons = parseAddons(rawAddons);
  if (rawAddons.some((id) => !Object.hasOwn(MOLLIE_ADDONS, id))) {
    return res.status(400).json({ error: "Option inconnue." });
  }
  if (grantAddons.length && grantPlan !== "lifetime") {
    return res.status(400).json({ error: "Les options ne se donnent qu'avec l'accès à vie." });
  }

  try {
    if (action === "grant") {
      await redisUnblockEmail(email);
      const lifetime = grantPlan === "lifetime";
      // The Gumroad subscription id, when there is one, ties the grant to the
      // purchase it stands in for.
      const gumroad = lifetime ? null : await findGumroadSubscriber(email).catch(() => null);
      await redisSetAccess(email, {
        plan: lifetime ? "admin_grant" : `admin_grant_${grantPlan}`,
        kind: grantPlan,
        type: lifetime ? "lifetime" : "subscription",
        status: "active",
        membershipId: gumroad?.id || null,
        ...(lifetime ? {} : { provider: "gumroad" }),
        grantedAt: new Date().toISOString(),
      });
      await redisGrantAddons(email, grantAddons);
      console.log("Access granted via admin lookup:", email, grantPlan, grantAddons.join("+") || "no add-on");
    } else if (action === "studio-grant") {
      // A Studio plan given by hand: no payment, no end date, until it is
      // taken back here. A paid subscription the address may have runs on.
      const studioPlan = String(req.body?.studioPlan || "agence");
      if (!PAID_PLANS.includes(studioPlan)) return res.status(400).json({ error: "Formule Studio invalide." });
      await setSaasPlan(email, studioPlan, { until: null, adminGrant: new Date().toISOString(), v2: true });
      await note(email, "admin-grant", { plan: studioPlan });
      console.log("Studio plan granted via admin lookup:", email, studioPlan);
    } else if (action === "studio-revoke") {
      await clearSaasPlan(email);
      await note(email, "admin-revoke");
      console.log("Studio plan revoked via admin lookup:", email);
    } else if (action === "reset-password") {
      // The password forgotten: taken off, every browser signed out. The
      // address creates a new one at its next visit.
      await clearPassword(email);
      console.log("Password reset via admin lookup:", email);
    } else if (action === "revoke") {
      await redisClearAccess(email);
      await redisClearAddons(email);
      console.log("Access revoked via admin lookup:", email);
    }

    const result = await buildLookup(email);
    if (action === "revoke") result.revoked = true;
    if (action === "grant") result.granted = true;
    if (action === "reset-password") result.passwordReset = true;
    if (action === "studio-grant") result.studioGranted = true;
    if (action === "studio-revoke") result.studioRevoked = true;
    return res.json(result);
  } catch (error) {
    console.error("Admin lookup failed:", error);
    return res.status(500).json({ error: "Lecture impossible." });
  }
}
