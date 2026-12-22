const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘",
  rdquo: "”", ldquo: "“", hellip: "…", bull: "•", middot: "·", eacute: "é", pound: "£", euro: "€",
};

/** Listing descriptions arrive as HTML. They are only ever shown and compared as plain text. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<(?:br|\/p|\/div|\/h[1-6]|\/li|\/ul|\/ol|\/tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
    .replace(/&([a-z]+);/gi, (whole, n) => ENTITIES[n.toLowerCase()] ?? whole)
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const words = (s: string) => s.toLowerCase().match(/[a-z][a-z0-9+#.'-]*[a-z0-9+#]|[a-z]/g) ?? [];

const COMPOUND_START = /(?:^|[^a-z])(?:sign|log|check|build|clean|start|set|roll|run|front|back|full|end|real|high|low|long|short|large|small|self|cross|multi|non|co|re|pre|post|open|closed|third|first|user|data|well|on|off|in|follow|day|part|time|cost|test|server|client|event|object|cloud|role|risk|two|three)-$/i;
const COMPOUND_END = /^(?:up|ups|in|ins|out|outs|end|time|side|based|driven|level|quality|source|stack|scale|party|facing|term|ready|related|specific|friendly|oriented|functional|wide|day|to|of|and|on)\b/;

/**
 * Joins a line to the one it wrapped onto. "sign-" + "ups" keeps its hyphen. "develop-" + "ment",
 * which typesetting tools such as LaTeX produce, loses it.
 */
export function joinWrapped(a: string, b: string): string {
  if (!/[a-z]-$/i.test(a) || !/^[a-z]/.test(b)) return `${a} ${b}`;
  return COMPOUND_START.test(a) || COMPOUND_END.test(b) ? a + b : a.slice(0, -1) + b;
}

/** Ad titles carry pay, location and slogans: "Developer - Fully Remote | Up to $85/hr" is a Developer. */
export function roleTitle(title: string): string {
  const first = title.split(/\s+[|–—-]\s+|\s*[|(\[]/)[0].trim();
  return first.length >= 4 ? first : title.trim();
}

/** Separators left hanging once a part of the line has been taken out. */
export const trimEnds = (s: string) => s.replace(/^[\s,;|·–—-]+|[\s,;:|·–—-]+$/g, "").replace(/\s{2,}/g, " ");

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
