import { LoadingNote } from "@/components/ui/loading-note";

/** Same height and colour as a page's banner, so nothing jumps when the page arrives. */
export default function Loading() {
  return (
    <>
      <div className="mb-6 grid min-h-44 rounded-lg bg-banner shadow-panel" aria-hidden="true">
        <div className="m-6 self-end sm:m-8">
          <div className="h-9 w-48 max-w-full rounded-md bg-on-dado/15" />
          <div className="mt-3 h-4 w-80 max-w-full rounded-md bg-on-dado/10" />
        </div>
      </div>
      <LoadingNote>Loading</LoadingNote>
    </>
  );
}
