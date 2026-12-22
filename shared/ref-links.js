// Tracked links with a commission (api/_refs.js, src/AdminRefs.jsx).
// A link whose code starts with "collab" pays 20 % of what its buyers first
// paid, less refunds. The others are only counted.
export const COLLAB_RATE = 0.2;
export const commissionRate = (code) => (/^collab/.test(String(code || "")) ? COLLAB_RATE : 0);
// Shown in /admin from the start, before their first click.
export const DEFAULT_LINKS = ["collabx"];
