"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "../ui/button";
import { Input } from "../ui/field-controls";

import { authClient } from "./client";

type Mode = "sign-in" | "sign-up";

/**
 * One form for both directions, because the fields are the same except for the
 * display name. Better Auth owns validation and the message it returns is shown
 * verbatim — the browser never invents a reason a sign-in failed.
 */
export function SignInForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signingUp = mode === "sign-up";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    // A dropped connection rejects the request instead of returning an error
    // object. A null result is that failure, stated plainly so the reader can
    // retry; nothing else is guessed.
    const result = await (signingUp
      ? authClient.signUp.email({ name, email, password })
      : authClient.signIn.email({ email, password })
    ).catch(() => null);

    if (!result) {
      setBusy(false);
      setError("We could not reach the server. Check your connection and try again.");
      return;
    }

    if (result.error) {
      setBusy(false);
      setError(result.error.message ?? "That did not work. Check your details and try again.");
      return;
    }

    // The session cookie is set by the response; the onboarding page reads it
    // on the server and sends a fresh client to the right place.
    router.push("/onboarding");
    router.refresh();
  }

  return (
    <div className="mt-8">
      <div className="flex items-center gap-2" role="group" aria-label="Account action">
        <Button
          type="button"
          variant={signingUp ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={signingUp}
          onClick={() => {
            setMode("sign-up");
            setError(null);
          }}
        >
          Create account
        </Button>
        <Button
          type="button"
          variant={signingUp ? "ghost" : "secondary"}
          size="sm"
          aria-pressed={!signingUp}
          onClick={() => {
            setMode("sign-in");
            setError(null);
          }}
        >
          Sign in
        </Button>
      </div>

      <form className="mt-6 space-y-5" onSubmit={submit} aria-busy={busy}>
        {signingUp ? (
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-ink">
              Name
            </label>
            <Input
              id="name"
              name="name"
              className="mt-1"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-ink">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            className="mt-1"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {signingUp ? (
            <p className="mt-1 text-sm text-ink-muted">
              We use it to sign you in and, later, to send deadline alerts.
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-ink">
            Password
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            className="mt-1"
            autoComplete={signingUp ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
          {signingUp ? <p className="mt-1 text-sm text-ink-muted">At least 8 characters.</p> : null}
        </div>

        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={busy} className="w-full sm:w-auto">
          {busy ? "Working…" : signingUp ? "Create account" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
