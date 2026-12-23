"use client";

import { CheckCircle2, Clock } from "lucide-react";
import { removeReview, sendReview } from "@/app/dashboard/(portal)/settings/actions";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { RemoveButton } from "@/components/ui/remove-button";
import { useAct } from "@/components/ui/toast";

type Mine = { name: string; detail: string; text: string; approved: boolean };

export function ReviewForm({ mine, name, role }: { mine: Mine | null; name: string; role: string | null }) {
  const { act, pending } = useAct();
  const Icon = mine?.approved ? CheckCircle2 : Clock;
  return (
    <>
      {mine && (
        <p className="mb-5 flex items-start gap-2 text-sm">
          <Icon className={`mt-0.5 size-4.5 shrink-0 ${mine.approved ? "text-good" : "text-warn"}`} aria-hidden="true" />
          <span>
            <span className="font-semibold">{mine.approved ? "On the home page" : "Waiting to be checked"}</span>
            <span className="block text-soft">{mine.approved ? "If you change it, it comes down until it's checked again." : "Only you can see it until then."}</span>
          </span>
        </p>
      )}
      <form
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          act(() => sendReview(data), { done: "Thanks. It goes up once it's been checked." });
        }}
        className="grid gap-4"
      >
        <Field label="What did it help with, or not?" htmlFor="review-text" hint="40 to 500 characters.">
          <textarea id="review-text" name="text" required minLength={40} maxLength={500} rows={4} defaultValue={mine?.text} className={inputStyle} />
        </Field>
        <Field label="Name to show" htmlFor="review-name" hint="A first name or initials are fine.">
          <input id="review-name" name="name" required maxLength={60} defaultValue={mine?.name ?? name.split(" ")[0]} className={inputStyle} />
        </Field>
        <Field label="Line under your name" htmlFor="review-detail" hint="Optional, such as the role you're aiming for.">
          <input id="review-detail" name="detail" maxLength={80} defaultValue={mine ? mine.detail : (role ?? "")} className={inputStyle} />
        </Field>
        <p className="text-xs text-soft">These three things are shown publicly on the home page if the review is approved. Nothing else from your account is.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" tone="plain" busy={pending}>
            {pending ? "Sending" : mine ? "Send changes" : "Send review"}
          </Button>
          {mine && <RemoveButton size="md" label="Withdraw review" title="Withdraw your review?" text="It's deleted, and comes off the home page if it's there." action={removeReview} done="Review withdrawn" />}
        </div>
      </form>
    </>
  );
}
