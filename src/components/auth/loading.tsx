import { Loader } from "@/components/stair-glyph";

/** Holds the form's place while Clerk's script arrives. */
export function FormLoading({ label }: { label: string }) {
  return (
    <div role="status" className="grid min-h-96 w-full place-items-center content-center gap-3 text-soft">
      <Loader className="size-9" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
