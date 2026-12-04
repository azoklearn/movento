// A light, line-by-line colouring of HTML, CSS and JS. No state across lines:
// good enough for a page being written live, and cheap to redo on the last
// line only. Returns [kind, text] pairs, rendered as text by React.

const TOKEN = /(<!--.*?(?:-->|$)|\/\*.*?(?:\*\/|$)|^\s*\/\/.*$)|(<\/?[a-zA-Z][\w-]*|\/?>)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)|(#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b)|(--[\w-]+)|\b(const|let|var|function|return|if|else|for|of|in|new|class|await|async|true|false|null|document|window|import|export)\b|([a-z][a-z-]*)(?=\s*:\s*[^/])|([a-zA-Z_:][\w:.-]*)(?=\s*=)|(@[a-z-]+|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|deg|fr)?\b)/g;

const KINDS = ["comment", "tag", "string", "hex", "var", "keyword", "prop", "attr", "num"];

export function tokenize(line) {
  const out = [];
  let last = 0;
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    if (m[0] === "") { TOKEN.lastIndex += 1; continue; }
    if (m.index > last) out.push(["plain", line.slice(last, m.index)]);
    let kind = "plain";
    for (let i = 1; i <= KINDS.length; i += 1) if (m[i] !== undefined) { kind = KINDS[i - 1]; break; }
    out.push([kind, m[0]]);
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push(["plain", line.slice(last)]);
  return out;
}

export const TOKEN_CLASS = {
  plain: "text-white/80",
  comment: "text-white/30 italic",
  tag: "text-[#FF8A9A]",
  string: "text-[#B8E5A1]",
  hex: "text-[#F7C98B]",
  var: "text-[#C9A2FF]",
  keyword: "text-[#C77DFF]",
  prop: "text-[#9AA8FF]",
  attr: "text-[#F2B5D0]",
  num: "text-[#F7C98B]",
};
