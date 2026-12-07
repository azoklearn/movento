// Calls to the studio's functions (api/saas.js, api/auth.js, api/mollie-checkout.js).
// Every call sends the session cookie; a 401 means the visitor is signed out.
export const API = "";

export class ApiError extends Error {
  constructor(message, status, data) { super(message); this.status = status; this.data = data; }
}

export async function call(path, body) {
  let r;
  try {
    r = await fetch(`${API}${path}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  } catch {
    throw new ApiError("Connexion impossible. Vérifie ton réseau et réessaie.", 0, null);
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(data.error || "Impossible pour le moment. Réessaie dans un instant.", r.status, data);
  return data;
}

// api/saas.js, one action per call: saas("me"), saas("search", { trade, city }) …
export const saas = (action, body) => call("/api/saas", { action, ...(body || {}) });
export const auth = (action, body) => call("/api/auth", { action, ...(body || {}) });

// What only the page knows of what its user does, for their journey in /admin
// (api/_journey.js): the page opened, the plans shown, a call or an email
// started, a message copied. Never waited for, never an error.
export function track(kind, data) {
  try {
    const path = typeof window !== "undefined" ? window.location.pathname : "";
    saas("track", { kind, path, ...(data || {}) }).catch(() => {});
  } catch { /* the journey is not the page's business */ }
}

export const euro = (n) => `${Number(n).toFixed(2).replace(/\.00$/, "").replace(".", ",")} €`;
export const euroRange = ([a, b]) => `${new Intl.NumberFormat("fr-FR").format(a)}–${new Intl.NumberFormat("fr-FR").format(b)} €`;

// The email the prompt library remembers for its member on this browser
// (src/App.jsx stores it on unlock). Only to suggest which email to sign up
// with: whether it really is a founding member is for the server to say.
export function libraryEmail() {
  try { return String(window.localStorage.getItem("movento_access_email") || ""); } catch { return ""; }
}
