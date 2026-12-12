"use client";

/**
 * Ends the Better Auth session and returns to the public catalogue.
 *
 * The button lives on the onboarding page, which is the only account surface
 * this task ships. Better Auth clears its cookie in the response; the refresh
 * makes the server-rendered header and catalogue see the signed-out state.
 */
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "../auth/client";
import { Button } from "../ui/button";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    setError(null);

    const result = await authClient.signOut();
    if (result.error) {
      setBusy(false);
      setError("Signing out did not work. Try again.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <span className="inline-flex items-center gap-3">
      <Button variant="ghost" size="sm" onClick={signOut} disabled={busy}>
        {busy ? "Signing out…" : "Sign out"}
      </Button>
      {error ? (
        <span role="alert" className="text-sm text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}
