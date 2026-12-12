import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getSession } from "@/src/auth/session";
import { SignInForm } from "@/src/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

/**
 * The one account surface. A signed-in visitor is sent straight to onboarding,
 * so the header's static "Account" link works in both states without the root
 * layout reading a cookie (which would make the whole shell dynamic).
 */
export default async function SignInPage() {
  const session = await getSession();
  if (session) redirect("/onboarding");

  return (
    <main id="main" className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <p className="text-sm tracking-wide text-ink-muted uppercase">Your account</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Keep track of what fits.</h1>
      <p className="mt-3 text-ink-muted">
        An account saves your profile, so scholarships can be ranked against it, and later keeps
        your applications and deadline reminders in one place.
      </p>
      <SignInForm />
      <p className="mt-10 text-sm">
        <Link href="/" className="text-accent">
          ← Back to scholarships
        </Link>
      </p>
    </main>
  );
}
