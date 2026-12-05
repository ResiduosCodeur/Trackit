"use client";

import { useActionState, useState } from "react";
import { usernameHint } from "@/lib/username";

export default function UsernameForm({
  save,
}: {
  save: (previous: string, form: FormData) => Promise<string>;
}) {
  const [error, action, pending] = useActionState(save, "");
  const [username, setUsername] = useState("");

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">Username</span>
        <input className="tk-input" name="username" autoComplete="username"
          autoCapitalize="none" spellCheck={false} required maxLength={50}
          value={username} onChange={(event) => setUsername(event.target.value)}
          aria-describedby="username-hint" />
      </label>
      <p id="username-hint" className="text-sm text-muted">{usernameHint}</p>
      {error && <p className="tk-error" role="alert">{error}</p>}
      <button type="submit" className="tk-btn-primary" disabled={pending}>
        {pending ? "Saving..." : "Continue"}
      </button>
    </form>
  );
}
