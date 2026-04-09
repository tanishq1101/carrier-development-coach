import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-base">
      <div className="animate-in">
        <SignIn
          appearance={{
            elements: {
              card: "bg-surface border shadow-ambient",
              formButtonPrimary: "btn-primary",
            },
          }}
        />
      </div>
    </div>
  );
}
