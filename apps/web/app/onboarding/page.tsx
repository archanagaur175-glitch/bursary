import type { Profile } from "@bursary/schema";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getSession } from "@/src/auth/session";
import { serverDatabase } from "@/src/db/server";
import { isMatchProfileBlank } from "@/src/match/evaluate";
import { profileToForm } from "@/src/profile/form";
import { ProfileForm } from "@/src/profile/profile-form";
import { loadProfile } from "@/src/profile/query";
import { SignOutButton } from "@/src/profile/sign-out-button";

export const metadata: Metadata = {
  title: "Your profile",
  robots: { index: false, follow: false },
};

/**
 * The onboarding page is a private surface: without a session there is nothing
 * to show, so a signed-out visitor is sent to sign-in rather than to an empty
 * form. A profile read that fails shows an honest panel — the form is not
 * rendered with blank answers, because saving it would erase the stored ones.
 */
export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  let profile: Profile | null = null;
  let unavailable = false;
  try {
    profile = await loadProfile(serverDatabase(), session.user.id);
  } catch (error) {
    // Name only: a driver message can carry the connection string.
    console.error("profile load failed:", error instanceof Error ? error.name : "unknown");
    unavailable = true;
  }

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm tracking-wide text-ink-muted uppercase">Your profile</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Tell us what you are looking for.</h1>
        <p className="mt-3 text-ink-muted">
          Every field is optional, and &ldquo;not stated&rdquo; is a real answer. The more you
          share, the better the matches — nothing is guessed on your behalf.
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
          <span>Signed in as {session.user.email}</span>
          {profile && !isMatchProfileBlank(profile) ? (
            <Link href="/matches" className="text-accent">
              See your matches
            </Link>
          ) : null}
          <SignOutButton />
        </p>
      </header>

      {unavailable ? (
        <section className="mt-8 rounded-md border border-line bg-surface p-5">
          <h2 className="font-display text-xl text-ink">
            Your answers are not available right now.
          </h2>
          <p className="mt-2 text-ink-muted">
            We could not reach the profile store, and nothing was changed.{" "}
            <Link href="/onboarding" className="text-accent">
              Try again
            </Link>{" "}
            or{" "}
            <Link href="/" className="text-accent">
              browse the catalogue
            </Link>
            .
          </p>
        </section>
      ) : (
        <ProfileForm initial={profileToForm(profile)} />
      )}
    </main>
  );
}
