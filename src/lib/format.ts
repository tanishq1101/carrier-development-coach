const DAY = 86400_000;

/** "today", "3 days ago", "12 Mar 2026". Pass `now` from the server to avoid hydration differences. */
export function ago(date: Date | string, now = new Date()) {
  const d = new Date(date);
  const days = Math.floor((now.getTime() - d.getTime()) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return day(d);
}

export const day = (date: Date | string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
