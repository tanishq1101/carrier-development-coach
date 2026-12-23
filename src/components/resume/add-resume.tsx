"use client";

import { FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Loader } from "@/components/stair-glyph";
import { Button, inputStyle } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";

export function AddResume({ first }: { first: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [paste, setPaste] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, start] = useTransition();
  const working = busy || refreshing;

  async function send(body: FormData) {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/resume", { method: "POST", body });
      const data = (await res.json()) as { error?: string; score?: number };
      if (!res.ok) throw new Error(data.error);
      toast(`Scored ${data.score} out of 100`);
      setPaste(false);
      start(() => {
        router.push("/dashboard/resume");
        router.refresh();
      });
    } catch (err) {
      setError((err instanceof Error && err.message) || "The upload didn't go through. Try again.");
    }
    setBusy(false);
  }
  function pick(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError("That file is over 5 MB. Export a smaller PDF.");
    const body = new FormData();
    body.set("file", file);
    void send(body);
  }

  return (
    <div id="add" className="scroll-mt-20">
      {paste ? (
        <form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            void send(new FormData(e.currentTarget));
          }}
        >
          <label htmlFor="resume-text" className="mb-1.5 block text-sm font-semibold">
            Resume text
          </label>
          <textarea id="resume-text" name="text" required rows={12} minLength={200} maxLength={60000} className={inputStyle} />
          <p className="mt-1.5 text-xs text-soft">Pasting skips the file and layout check. Upload the real file before you apply anywhere.</p>
          <div className="mt-4 flex gap-2">
            <Button type="submit" busy={working}>
              {working ? "Scoring" : "Score this text"}
            </Button>
            <Button tone="quiet" onClick={() => setPaste(false)}>
              Upload a file instead
            </Button>
          </div>
        </form>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={`rounded-lg border-2 border-dashed px-6 text-center transition-colors ${first ? "py-14" : "py-7"} ${over ? "border-brass bg-warn-wash" : "border-line"}`}
        >
          {working ? <Loader className="mx-auto size-12 text-link" /> : <FileUp className={`mx-auto size-8 text-link transition-transform duration-200 ${over ? "-translate-y-1.5" : ""}`} aria-hidden="true" />}
          <p className="mt-3 font-semibold" role="status">{working ? "Reading your resume" : "Drop your resume here"}</p>
          <p className="mt-1 text-sm text-soft">PDF or Word, up to 5 MB. The file itself isn&rsquo;t kept.</p>
          <input ref={input} type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" tabIndex={-1} aria-label="Resume file" onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }} />
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button busy={working} onClick={() => input.current?.click()}>
              {working ? "Scoring" : "Choose file"}
            </Button>
            <Button tone="plain" disabled={working} onClick={() => setPaste(true)}>
              Paste text
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-md bg-bad-wash px-4 py-3 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
