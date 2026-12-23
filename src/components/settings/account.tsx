"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";

export function PasswordForm() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    const res = await authClient.changePassword({ currentPassword: String(data.get("current")), newPassword: String(data.get("next")), revokeOtherSessions: true }).catch(() => null);
    setBusy(false);
    if (!res || res.error) return setError(res?.error?.message ?? "Couldn't reach the server. Try again.");
    form.reset();
    toast("Password changed. Other devices were signed out.");
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-4">
      <Field label="Current password" htmlFor="current">
        <input id="current" name="current" type="password" required autoComplete="current-password" className={inputStyle} />
      </Field>
      <Field label="New password" htmlFor="next" hint="At least 10 characters." error={error || undefined}>
        <input id="next" name="next" type="password" required minLength={10} maxLength={128} autoComplete="new-password" className={inputStyle} />
      </Field>
      <div>
        <Button type="submit" tone="plain" busy={busy}>
          {busy ? "Changing" : "Change password"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (!hasPassword && String(data.get("confirm")).trim().toLowerCase() !== "delete") return setError('Type "delete" to confirm.');
    setBusy(true);
    setError("");
    const res = await authClient.deleteUser(hasPassword ? { password: String(data.get("confirm")) } : {}).catch(() => null);
    if (!res || res.error) {
      setBusy(false);
      return setError(res?.error?.message ?? "Couldn't reach the server. Try again.");
    }
    window.location.replace("/");
  }
  return (
    <>
      <Button tone="danger" onClick={() => dialog.current?.showModal()}>
        Delete account
      </Button>
      <dialog ref={dialog} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-6 text-ink">
        <h2 className="text-[1.25rem]">Delete your account?</h2>
        <p className="mt-2 text-sm text-soft">Your resumes, plan, jobs, interviews, coach messages and portfolio are deleted now. This can&rsquo;t be undone.</p>
        <form method="post" onSubmit={submit} className="mt-5 grid gap-5">
          <Field label={hasPassword ? "Your password" : 'Type "delete"'} htmlFor="confirm" error={error || undefined}>
            <input id="confirm" name="confirm" type={hasPassword ? "password" : "text"} required autoComplete={hasPassword ? "current-password" : "off"} className={inputStyle} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button tone="plain" onClick={() => dialog.current?.close()}>
              Keep my account
            </Button>
            <Button type="submit" tone="danger" busy={busy}>
              {busy ? "Deleting" : "Delete everything"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
