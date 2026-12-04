// The data a Next.js page is rendered from (its "flight" payload), read row by
// row and written back. Used to build the site templates
// (scripts/build-templates.mjs) and to write a business into one
// (api/_templates.js).
//
// A row is `<id>:<json>\n`, or `<id>:<tag>…\n` for the rows React reads
// another way (I: a script to load, HL: a hint…), or `<id>:T<hex length>,<text>`
// for a long text, whose length counts UTF-8 bytes and which ends without \n.
const enc = new TextEncoder();
const dec = new TextDecoder();

export function parseRows(flight) {
  const bytes = enc.encode(flight);
  const rows = [];
  const find = (b, from) => { for (let k = from; k < bytes.length; k++) if (bytes[k] === b) return k; return -1; };
  let i = 0;
  while (i < bytes.length) {
    const colon = find(58, i);
    if (colon < 0) break;
    const id = dec.decode(bytes.subarray(i, colon));
    if (bytes[colon + 1] === 84) {
      const comma = find(44, colon + 2);
      const len = parseInt(dec.decode(bytes.subarray(colon + 2, comma)), 16);
      rows.push({ id, kind: "T", text: dec.decode(bytes.subarray(comma + 1, comma + 1 + len)) });
      i = comma + 1 + len;
      continue;
    }
    const nl = find(10, colon + 1);
    const body = dec.decode(bytes.subarray(colon + 1, nl < 0 ? bytes.length : nl));
    let kind = "raw";
    let value;
    if (/^[[{"]/.test(body) || /^(null|true|false|-?\d)/.test(body)) { try { value = JSON.parse(body); kind = "json"; } catch { kind = "raw"; } }
    rows.push({ id, kind, body, value });
    i = nl < 0 ? bytes.length : nl + 1;
  }
  return rows;
}

export const serializeRows = (rows) => rows.map((r) => (r.kind === "T" ? `${r.id}:T${enc.encode(r.text).length.toString(16)},${r.text}` : `${r.id}:${r.kind === "json" ? JSON.stringify(r.value) : r.body}\n`)).join("");

// The same, for rows stored as [id, "j" | "r" | "t", payload].
export const serializeStored = (rows) => rows.map(([id, kind, payload]) => (kind === "t" ? `${id}:T${enc.encode(payload).length.toString(16)},${payload}` : `${id}:${kind === "j" ? JSON.stringify(payload) : payload}\n`)).join("");
