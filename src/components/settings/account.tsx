"use client";

import { useClerk, useReverification } from "@clerk/nextjs";
import { useRef, useState, type FormEvent } from "react";
import { Button, Field, inputStyle } from "@/components/ui/primitives";

/** Clerk's own panel: name, email, phone, password, Google, and the devices signed in. */
export function ManageAccount() {
  const clerk = useClerk();
  return (
    <Button tone="plain" disabled={!clerk.loaded} onClick={() => clerk.openUserProfile()}>
      Manage account
    </Button>
  );
}

const askToDelete = () => fetch("/api/account", { method: "DELETE" });

export function DeleteAccount() {
  const clerk = useClerk();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Clerk asks for a password or a code first when the last sign-in wasn't recent.
  const erase = useReverification(askToDelete);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (String(new FormData(e.currentTarget).get("confirm")).trim().toLowerCase() !== "delete") return setError('Type "delete" to confirm.');
    setBusy(true);
    setError("");
    // An open <dialog> sits above everything, Clerk's question included.
    dialog.current?.close();
    try {
      const res = await erase();
      if (res?.ok) {
        const leave = () => window.location.replace("/");
        return await clerk.signOut(leave).catch(leave);
      }
      const body = (await res?.json().catch(() => null)) as { error?: string } | null | undefined;
      setError(body?.error ?? "Your account wasn't deleted. Try again.");
    } catch {
      setError("Your account wasn't deleted, because we couldn't confirm it's you. Try again.");
    }
    setBusy(false);
    dialog.current?.showModal();
  }
  return (
    <>
      <Button tone="danger" busy={busy} onClick={() => dialog.current?.showModal()}>
        {busy ? "Deleting" : "Delete account"}
      </Button>
      <dialog ref={dialog} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-6 text-ink">
        <h2 className="text-[1.25rem]">Delete your account?</h2>
        <p className="mt-2 text-sm text-soft">Your sign-in, resumes, plan, jobs, interviews, coach messages and portfolio are deleted now. This can&rsquo;t be undone.</p>
        <form method="post" onSubmit={submit} className="mt-5 grid gap-5">
          <Field label={'Type "delete"'} htmlFor="confirm" error={error || undefined}>
            <input id="confirm" name="confirm" required autoComplete="off" className={inputStyle} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button tone="plain" onClick={() => dialog.current?.close()}>
              Keep my account
            </Button>
            <Button type="submit" tone="danger">
              Delete everything
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
