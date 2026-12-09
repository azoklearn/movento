// An anonymous id for this browser, first-party and kept in localStorage: it
// ties the onboarding a visitor went through to the payment they make later
// (sent with the checkout, stored in the Mollie payment's metadata), without
// asking for an email before paying. No name, no email, no IP: the server
// links it to an email only once a payment is tied to one (api/_mollie.js).
const KEY = "movento_vid";

export function visitorId() {
  try {
    // The same id and format the free copies already use (src/App.jsx).
    let id = window.localStorage.getItem(KEY);
    if (!/^[a-z0-9]{16,40}$/.test(id || "")) {
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

// Where the visit came from, as the link said it (utm_source, ref): kept with
// the onboarding so the admin sees which channel brought whom.
export function visitSource() {
  try {
    const q = new URLSearchParams(window.location.search);
    return String(q.get("utm_source") || q.get("ref") || "").slice(0, 40);
  } catch {
    return "";
  }
}

// One step of the onboarding, sent without waiting (keepalive: it still goes
// out when the page navigates away right after, as on the last step).
export function reportOnboarding(data) {
  const visitor = visitorId();
  if (!visitor) return;
  try {
    fetch("/api/saas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      keepalive: true,
      body: JSON.stringify({ action: "onboarding-visit", visitor, source: visitSource(), ...data }),
    }).catch(() => {});
  } catch { /* tracking never blocks the page */ }
}
