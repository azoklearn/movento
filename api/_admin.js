// Who may use the admin endpoints: whoever holds ADMIN_TOKEN (the /admin page
// stores it), or a signed-in account whose email is in ADMIN_EMAILS
// (comma-separated, set on Vercel, never in the code: the repository is
// public). Fails closed: neither set, nobody gets in.
//
// Sign-in does not verify an address (the first person to enter it sets its
// password), so an address goes in ADMIN_EMAILS only once its owner has set
// their password.
import { isAdminAuthorized, normalizeEmail } from "./_shared.js";
import { sessionEmail } from "./_auth.js";

const adminEmails = () => String(process.env.ADMIN_EMAILS || "").split(",").map((e) => normalizeEmail(e)).filter(Boolean);

export async function isAdminRequest(req) {
  if (isAdminAuthorized(req)) return true;
  const admins = adminEmails();
  if (!admins.length) return false;
  const email = await sessionEmail(req).catch(() => null);
  return Boolean(email && admins.includes(normalizeEmail(email)));
}
