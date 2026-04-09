import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-base">
      <div className="animate-in">
        <SignUp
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
