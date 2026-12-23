"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { authClient } from "@/lib/auth-client";

type Social = { google: boolean; github: boolean };

function PasswordInput({ id, autoComplete, describe }: { id: string; autoComplete: string; describe?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input id={id} name="password" type={shown ? "text" : "password"} required minLength={10} maxLength={128} autoComplete={autoComplete} aria-describedby={describe} className={`${inputStyle} pr-16`} />
      <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label="Show password" className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-soft hover:text-ink">
        {shown ? "Hide" : "Show"}
      </button>
    </div>
  );
}

const never = () => () => {};
/** False in the HTML the server sends, true once this page's script is running and can handle the form. */
const useReady = () => useSyncExternalStore(never, () => true, () => false);

function useSubmit(run: (data: FormData) => Promise<{ error?: { message?: string; status?: number } | null }>, onDone: () => void) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = useReady();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { error: failed } = await run(new FormData(e.currentTarget));
      if (!failed) return onDone();
      setError(failed.status === 429 ? "Too many attempts. Wait a minute, then try again." : (failed.message ?? "That didn't work. Try again."));
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
    setBusy(false);
  };
  return { submit, busy, ready, error };
}

const Problem = ({ text }: { text: string }) =>
  text ? (
    <p role="alert" className="rounded-md bg-bad-wash px-3 py-2.5 text-sm">
      {text}
    </p>
  ) : null;

// A full page load, so every server component sees the new session.
const enter = (next: string) => () => window.location.assign(next);

function SocialButtons({ social, next }: { social: Social; next: string }) {
  if (!social.google && !social.github) return null;
  const go = (provider: "google" | "github") => () => authClient.signIn.social({ provider, callbackURL: next, errorCallbackURL: "/sign-in" });
  return (
    <div className="mb-6 grid gap-2 border-b border-line pb-6">
      {social.google && (
        <Button tone="plain" onClick={go("google")}>
          Continue with Google
        </Button>
      )}
      {social.github && (
        <Button tone="plain" onClick={go("github")}>
          Continue with GitHub
        </Button>
      )}
    </div>
  );
}

export function SignInForm({ next, social, canReset, notice }: { next: string; social: Social; canReset: boolean; notice?: string }) {
  const { submit, busy, ready, error } = useSubmit(
    (d) => authClient.signIn.email({ email: String(d.get("email")), password: String(d.get("password")) }),
    enter(next),
  );
  return (
    <>
      <h1 className="mb-6 text-[1.875rem]">Sign in</h1>
      {notice && <p className="mb-5 rounded-md bg-good-wash px-3 py-2.5 text-sm">{notice}</p>}
      <SocialButtons social={social} next={next} />
      <form method="post" onSubmit={submit} className="grid gap-5">
        <Field label="Email" htmlFor="email">
          <input id="email" name="email" type="email" required autoComplete="email" className={inputStyle} />
        </Field>
        <Field label="Password" htmlFor="password">
          <PasswordInput id="password" autoComplete="current-password" />
        </Field>
        <Problem text={error} />
        <Button type="submit" busy={busy} disabled={!ready}>
          {busy ? "Signing in" : "Sign in"}
        </Button>
      </form>
      <div className="mt-6 grid gap-2 text-sm text-soft">
        {canReset && (
          <Link href="/forgot-password" className="prose-link w-fit">
            Forgot your password?
          </Link>
        )}
        <p>
          New here?{" "}
          <Link href="/sign-up" className="prose-link">
            Create an account
          </Link>
        </p>
      </div>
    </>
  );
}

export function SignUpForm({ next, social }: { next: string; social: Social }) {
  const { submit, busy, ready, error } = useSubmit(
    (d) => authClient.signUp.email({ name: String(d.get("name")).trim(), email: String(d.get("email")), password: String(d.get("password")) }),
    enter(next),
  );
  return (
    <>
      <h1 className="mb-6 text-[1.875rem]">Create your account</h1>
      <SocialButtons social={social} next={next} />
      <form method="post" onSubmit={submit} className="grid gap-5">
        <Field label="Name" htmlFor="name">
          <input id="name" name="name" required maxLength={80} autoComplete="name" className={inputStyle} />
        </Field>
        <Field label="Email" htmlFor="email">
          <input id="email" name="email" type="email" required autoComplete="email" className={inputStyle} />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 10 characters. A short sentence works well.">
          <PasswordInput id="password" autoComplete="new-password" />
        </Field>
        <Problem text={error} />
        <p className="text-sm text-soft">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="prose-link">
            terms
          </Link>
          . The{" "}
          <Link href="/privacy" className="prose-link">
            privacy policy
          </Link>{" "}
          says what is stored and who sees it.
        </p>
        <Button type="submit" busy={busy} disabled={!ready}>
          {busy ? "Creating account" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-soft">
        Have an account?{" "}
        <Link href="/sign-in" className="prose-link">
          Sign in
        </Link>
      </p>
    </>
  );
}

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const { submit, busy, ready, error } = useSubmit(
    (d) => authClient.requestPasswordReset({ email: String(d.get("email")), redirectTo: "/reset-password" }),
    () => setSent(true),
  );
  return (
    <>
      <h1 className="mb-3 text-[1.875rem]">Reset your password</h1>
      {sent ? (
        <p role="status" className="text-soft">
          If that address has an account, a link is on its way. It works for one hour.
        </p>
      ) : (
        <form method="post" onSubmit={submit} className="mt-6 grid gap-5">
          <Field label="Email" htmlFor="email">
            <input id="email" name="email" type="email" required autoComplete="email" className={inputStyle} />
          </Field>
          <Problem text={error} />
          <Button type="submit" busy={busy} disabled={!ready}>
            {busy ? "Sending link" : "Send link"}
          </Button>
        </form>
      )}
    </>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { submit, busy, ready, error } = useSubmit((d) => authClient.resetPassword({ newPassword: String(d.get("password")), token }), enter("/sign-in?reset=1"));
  return (
    <form method="post" onSubmit={submit} className="grid gap-5">
      <h1 className="text-[1.875rem]">Choose a new password</h1>
      <Field label="New password" htmlFor="password" hint="At least 10 characters. You'll be signed out everywhere else.">
        <PasswordInput id="password" autoComplete="new-password" />
      </Field>
      <Problem text={error} />
      <Button type="submit" busy={busy} disabled={!ready}>
        {busy ? "Saving password" : "Save password"}
      </Button>
    </form>
  );
}
