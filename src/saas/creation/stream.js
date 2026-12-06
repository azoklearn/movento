// NDJSON streams from /api/saas (site-generate, site-chat): one JSON object
// per line. While a site is created, the deltas are the texts written into
// its template, as the JSON the server reads (state.html holds them joined).
// A quota or auth refusal comes back before the stream as a normal
// JSON error with its status, thrown as the same ApiError call() throws.
import { API, ApiError } from "../api.js";

export async function streamSaas(action, body, { onEvent, signal } = {}) {
  let r;
  try {
    r = await fetch(`${API}/api/saas`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
      body: JSON.stringify({ action, ...(body || {}) }),
      signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    throw new ApiError("Connexion impossible. Vérifie ton réseau et réessaie.", 0, null);
  }
  const type = r.headers.get("content-type") || "";
  if (!r.ok) {
    const data = await r.json().catch(() => ({}));
    throw new ApiError(data.error || "Impossible pour le moment. Réessaie dans un instant.", r.status, data);
  }
  // A plain JSON answer (no stream): treated as a single event.
  if (type.includes("application/json") && !type.includes("ndjson")) {
    const data = await r.json().catch(() => ({}));
    if (data.error) throw new ApiError(data.error, r.status, data);
    onEvent?.({ t: "done", ...data });
    return;
  }

  if (!r.body) throw new ApiError("Ton navigateur ne peut pas suivre la création en direct. Recharge la page.", 0, null);
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  const flush = (line) => {
    const s = line.trim();
    if (!s) return;
    let ev;
    try { ev = JSON.parse(s); } catch { return; }
    if (ev && typeof ev === "object") onEvent?.(ev);
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl = buf.indexOf("\n");
    while (nl !== -1) {
      flush(buf.slice(0, nl));
      buf = buf.slice(nl + 1);
      nl = buf.indexOf("\n");
    }
  }
  buf += decoder.decode();
  flush(buf);
}

// One generation per site and per tab. The job outlives the screen: leaving
// /app/creation/<id> and coming back within the studio picks the same stream
// up with everything received so far. React's double effects in development
// attach twice to one job instead of paying for two generations.
const jobs = new Map();

export function generationJob(id) {
  return jobs.get(id) || null;
}

// `design`: the template to make the site from, when the user picked another.
export function startGeneration(id, design = "", prompt = "") {
  const old = jobs.get(id);
  if (old && old.state.status === "running") return old;
  const job = {
    id,
    state: { status: "running", start: null, html: "", progressChars: 0, done: null, error: "", errorStatus: 0, startedAt: Date.now(), firstDeltaAt: 0 },
    listeners: new Set(),
  };
  const emit = () => job.listeners.forEach((fn) => fn(job.state));
  const set = (patch) => { job.state = { ...job.state, ...patch }; emit(); };
  // Deltas are frequent: joined into one string, announced once per frame.
  let pending = "";
  let raf = 0;
  const flushDeltas = () => {
    raf = 0;
    if (!pending) return;
    const html = job.state.html + pending;
    pending = "";
    set({ html, firstDeltaAt: job.state.firstDeltaAt || Date.now() });
  };
  const schedule = () => {
    if (raf) return;
    raf = typeof requestAnimationFrame === "function" && typeof document !== "undefined" && !document.hidden
      ? requestAnimationFrame(flushDeltas)
      : setTimeout(flushDeltas, 60);
  };

  jobs.set(id, job);
  streamSaas("site-generate", { id, ...(design ? { design } : {}), ...(prompt ? { prompt } : {}) }, {
    onEvent: (ev) => {
      if (ev.t === "start") set({ start: { design: ev.design || null, business: ev.business || null, ring: Array.isArray(ev.ring) ? ev.ring : [], template: ev.template && typeof ev.template === "object" ? ev.template : null } });
      else if (ev.t === "delta" && typeof ev.v === "string") { pending += ev.v; schedule(); }
      else if (ev.t === "progress" && Number.isFinite(ev.chars)) set({ progressChars: Math.max(job.state.progressChars, ev.chars) });
      else if (ev.t === "done") { flushDeltas(); set({ status: "done", done: { site: ev.site || null, url: ev.url || "", previewUrl: ev.previewUrl || "", html: typeof ev.html === "string" ? ev.html : "" } }); }
      else if (ev.t === "error") { flushDeltas(); set({ status: "error", error: ev.error || "La création a échoué. Réessaie dans un instant." }); }
    },
  })
    .then(() => {
      flushDeltas();
      if (job.state.status === "running") set({ status: "error", error: "La connexion s'est coupée avant la fin. Réessaie : ton site reprendra de zéro." });
    })
    .catch((e) => {
      flushDeltas();
      set({ status: "error", error: e?.message || "La création a échoué.", errorStatus: e?.status || 0, errorData: e?.data || null });
    });
  return job;
}

export function forgetGeneration(id) {
  const job = jobs.get(id);
  if (job && job.state.status !== "running") jobs.delete(id);
}

export function subscribe(job, fn) {
  job.listeners.add(fn);
  return () => job.listeners.delete(fn);
}
