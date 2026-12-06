// Keep the Studio picker in sync with the public prompt gallery. The private
// onlyFor entry and files not on sale stay out of the server-side allowlist.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "src/App.jsx"), "utf8");
const entries = source.slice(source.indexOf("const prompts = ["), source.indexOf("// Only prompts whose .md"));
const available = source.slice(source.indexOf("const AVAILABLE_FILES = new Set(["), source.indexOf("// A prompt carrying"));
const files = new Set([...available.matchAll(/"([^"\n]+\.md)"/g)].map((match) => match[1]));
const field = (line, name) => {
  const match = line.match(new RegExp(`${name}: ("(?:\\\\.|[^"\\\\])*")`));
  return match ? JSON.parse(match[1]) : "";
};
const catalog = entries.split("\n")
  .filter((line) => line.trimStart().startsWith("{ title:") && !line.includes("onlyFor:"))
  .map((line) => ({
    file: field(line, "file"),
    title: field(line, "title"),
    category: field(line, "category"),
    preview: field(line, "preview"),
    tags: JSON.parse(line.match(/tags: (\[[^\]]*\])/)?.[1] || "[]"),
  }))
  .filter((item) => files.has(item.file));
if (catalog.length < 200 || catalog.some((item) => !item.title || !item.preview)) throw new Error("Studio prompt catalog could not be generated from the public gallery.");
writeFileSync(join(root, "shared/studio-prompt-catalog.js"), `// Generated from src/App.jsx by scripts/studio-prompt-catalog.mjs.\nexport const STUDIO_PROMPT_CATALOG = ${JSON.stringify(catalog, null, 2)};\n`);
console.log(`Studio catalog: ${catalog.length} public prompts`);
