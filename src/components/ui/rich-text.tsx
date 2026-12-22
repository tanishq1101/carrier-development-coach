import { Fragment, type ReactNode } from "react";

/** Shows **bold** and lists. Everything else stays plain text, so a reply can't inject markup. */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>));
}

export function RichText({ text }: { text: string }) {
  const blocks: ({ list: string[] } | { p: string })[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/^#+\s*/, "").trimEnd();
    const item = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/)?.[1];
    const last = blocks.at(-1);
    if (item !== undefined) {
      if (last && "list" in last) last.list.push(item);
      else blocks.push({ list: [item] });
    } else if (line.trim()) blocks.push({ p: line });
  }
  return (
    <div className="space-y-2.5">
      {blocks.map((b, i) =>
        "list" in b ? (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-brass">
            {b.list.map((x, k) => (
              <li key={k}>{inline(x)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.p)}</p>
        ),
      )}
    </div>
  );
}
