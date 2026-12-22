/** Where to go after signing in. Only paths on this site are allowed, so a link can't send people elsewhere. */
export function safeNext(value: unknown, fallback = "/dashboard") {
  if (typeof value !== "string" || !/^\/(?![/\\])[^\s\\]*$/.test(value)) return fallback;
  return value;
}
