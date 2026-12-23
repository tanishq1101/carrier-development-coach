import type { ReactNode } from "react";
import { Loader } from "@/components/stair-glyph";

/** Fills a space that is still being worked out. Says what's happening, so the wait makes sense. */
export function LoadingNote({ children, className = "py-20" }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={`grid justify-items-center gap-4 text-center text-soft ${className}`}>
      <Loader className="size-14 text-dado dark:text-on-dado-soft" />
      <p>{children}</p>
    </div>
  );
}
