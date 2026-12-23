"use client";

import { useState } from "react";
import { Button, inputStyle } from "@/components/ui/primitives";
import { BandIcon } from "@/components/ui/charts";
import { reviewBullet } from "@/server/engines/bullets";

/** The real bullet checker, running in the browser. Nothing typed here is sent anywhere. */
export function TryLine() {
  const [text, setText] = useState("Responsible for managing the college website");
  const [result, setResult] = useState(() => reviewBullet(text));
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) setResult(reviewBullet(text.trim()));
      }}
      className="rounded-lg border border-line/70 bg-surface p-4 shadow-panel sm:p-5"
    >
      <label htmlFor="try-line" className="block text-sm font-semibold">
        Try it on one line of your resume
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input id="try-line" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} className={inputStyle} />
        <Button type="submit" className="shrink-0">
          Check line
        </Button>
      </div>
      <div aria-live="polite" className="mt-4 border-t border-line pt-4 text-sm">
        <p className="flex items-center gap-2 font-semibold">
          <BandIcon score={result.score} />
          <span className="tabular">{result.score} out of 100</span>
        </p>
        {result.problems.length > 0 ? (
          <ul className="mt-2 space-y-1 text-soft">
            {result.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-soft">Opens with an action and shows a result. Leave it as it is.</p>
        )}
        {result.rewrite && (
          <p className="mt-3 border-l-2 border-brass pl-3">
            {result.rewrite}
          </p>
        )}
      </div>
      <p className="mt-3 text-xs text-soft">This runs in your browser. Nothing you type here is sent anywhere.</p>
    </form>
  );
}
