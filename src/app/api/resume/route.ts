import { AppError } from "@/server/services/errors";
import { extractResume, fromText, MAX_UPLOAD_BYTES } from "@/server/services/extract";
import { addResume } from "@/server/services/resume";
import { respond } from "@/server/respond";

export const maxDuration = 30;

export async function POST(request: Request) {
  return respond(async (user) => {
    // Refused before reading, so an oversized body never fills memory.
    if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 100_000) throw new AppError("That file is over 5 MB. Export a smaller PDF.", 413);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const text = form?.get("text");
    let row;
    if (file instanceof File && file.size) {
      const found = await extractResume({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
      row = await addResume(user.id, { fileName: file.name.slice(0, 160), ...found });
    } else if (typeof text === "string" && text.trim()) {
      row = await addResume(user.id, { fileName: "Pasted text", ...fromText(text.slice(0, 60_000)) });
    } else throw new AppError("Choose a PDF or Word file, or paste the text.");
    return { id: row.id, version: row.version, score: row.atsScore };
  });
}
