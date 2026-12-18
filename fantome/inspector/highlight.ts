/**
 * A light syntax colouring, enough to read a component at a glance: comments,
 * strings, keywords, JSX tags and literals. Not a parser: a quote inside JSX
 * text may colour the rest of its line, which is fine for a showcase.
 */
export type Kind = "c" | "s" | "k" | "t" | "n" | "p" | "x";
export interface Token {
  k: Kind;
  s: string;
}

const TSX = new RegExp(
  [
    String.raw`(?<c>\/\/[^\n]*|\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\})`,
    String.raw`(?<s>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|` + "`(?:[^`\\\\]|\\\\.)*`)",
    String.raw`(?<k>\b(?:import|from|export|default|function|const|let|return|if|else|type|interface|async|await|new|typeof|as|for|of|in|while|switch|case|break|try|catch|finally|throw|extends|keyof|readonly|void)\b)`,
    String.raw`(?<t><\/?[A-Za-z][\w.]*|\/>)`,
    String.raw`(?<n>\b(?:true|false|null|undefined)\b|\b\d+(?:\.\d+)?\b)`,
  ].join("|"),
  "g",
);

const JSON_RE = new RegExp(
  [
    String.raw`(?<p>"(?:[^"\\]|\\.)*"(?=\s*:))`,
    String.raw`(?<s>"(?:[^"\\]|\\.)*")`,
    String.raw`(?<n>\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)`,
  ].join("|"),
  "g",
);

function tokenize(src: string, re: RegExp): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of src.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ k: "x", s: src.slice(last, at) });
    const kind = (Object.entries(m.groups ?? {}).find(([, v]) => v !== undefined)?.[0] ?? "x") as Kind;
    out.push({ k: kind, s: m[0] });
    last = at + m[0].length;
  }
  if (last < src.length) out.push({ k: "x", s: src.slice(last) });
  return out;
}

export const highlight = (src: string, lang: "tsx" | "json"): Token[] => tokenize(src, lang === "tsx" ? TSX : JSON_RE);
