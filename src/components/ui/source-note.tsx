/** Says who produced a result, so nobody mistakes a rule for a model or the other way round. */
export function SourceNote({ by }: { by: string | null | undefined }) {
  if (!by) return null;
  const text = { ai: "Written by the connected AI model. Check facts before you use it.", "built-in": "From built-in rules, no AI model used.", you: "Edited by you." }[by];
  return text ? <p className="text-xs text-soft">{text}</p> : null;
}
