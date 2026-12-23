// The still shown on every gallery card before its clip plays, and the clip's
// own ratio, so a card has its picture at once and never changes height.
//
// Writes src/posters.json from what is really in public/posters:
//   { "p": { "<prompt slug>": width / height }, "bg": ["<clip id>"] }
// A still that is not on disk is not in the list, and the card then does
// without: a missing file here is not a 404, the SPA rewrite answers it with
// index.html, which no browser can decode as a picture.
//
// Where ffmpeg is installed (not on Vercel), the stills missing for new
// prompts and new background clips are made first. Commit what it writes to
// public/posters along with the prompt.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { STUDIO_PROMPT_CATALOG } from "../shared/studio-prompt-catalog.js";

const run = promisify(execFile);
const dir = "public/posters";
const bgDir = join(dir, "bg");
mkdirSync(bgDir, { recursive: true });

// Same as slugify and clipId in src/App.jsx.
const slugify = (value) => String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const clipId = (url) => { let h = 5381; for (const c of url) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };

const hasFfmpeg = !process.env.VERCEL && await run("ffmpeg", ["-version"]).then(() => true, () => false);
if (hasFfmpeg) {
  const clips = existsSync("src/backgrounds.json") ? [...new Set(JSON.parse(readFileSync("src/backgrounds.json", "utf8")).map((c) => c.url))] : [];
  const missing = [
    ...STUDIO_PROMPT_CATALOG.filter((p) => /^https?:/.test(p.preview || "")).map((p) => ({ url: p.preview, out: join(dir, `${slugify(p.title)}.webp`), vf: "scale='min(640,iw)':-2:flags=lanczos", q: "64", times: [2, 4, 0.5, 0] })),
    ...clips.map((url) => ({ url, out: join(bgDir, `${clipId(url)}.webp`), vf: "scale=640:360:force_original_aspect_ratio=increase,crop=640:360", q: "60", times: [1.5, 0] })),
  ].filter((job) => !existsSync(job.out));
  const tmp = missing.length ? mkdtempSync(join(tmpdir(), "posters-")) : null;
  // A few at most: a host that is down must not hold a build.
  for (const job of missing.slice(0, 12)) {
    try {
      const file = join(tmp, "clip");
      await run("curl", ["-sfL", "-m", "60", "-H", "Referer: https://movento.dev/", "-o", file, job.url]);
      for (const at of job.times) {
        await run("ffmpeg", ["-y", "-v", "error", "-ss", String(at), "-i", file, "-frames:v", "1", "-vf", job.vf, "-c:v", "libwebp", "-quality", job.q, job.out]).catch(() => {});
        if (existsSync(job.out) && statSync(job.out).size > 400) { console.log(`poster made: ${job.out}`); break; }
        rmSync(job.out, { force: true });
      }
    } catch { console.warn(`no poster for ${job.url}`); }
  }
  if (tmp) rmSync(tmp, { recursive: true, force: true });
}

// Width and height, read in the WebP header.
function sizeOf(file) {
  const b = readFileSync(file);
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return null;
}

const p = {};
for (const name of readdirSync(dir).filter((f) => f.endsWith(".webp")).sort()) {
  const size = sizeOf(join(dir, name));
  if (size?.[0] && size[1]) p[name.slice(0, -5)] = Math.round((size[0] / size[1]) * 10000) / 10000;
}
const bg = readdirSync(bgDir).filter((f) => f.endsWith(".webp") && statSync(join(bgDir, f)).size > 400).map((f) => f.slice(0, -5)).sort();
writeFileSync("src/posters.json", `${JSON.stringify({ p, bg })}\n`);
const without = STUDIO_PROMPT_CATALOG.filter((x) => !p[slugify(x.title)]).length;
console.log(`${Object.keys(p).length} prompt stills, ${bg.length} background stills${without ? `, ${without} prompts without one` : ""}`);
