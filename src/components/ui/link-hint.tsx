"use client";

import { useLinkStatus } from "next/link";

/** A line that runs along the bottom of a link while the next page is on its way. Its link needs `relative overflow-hidden`. */
export function LinkHint() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" data-pending={pending || undefined} className="link-hint" />;
}
