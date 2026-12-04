"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import PasswordField from "../profile/PasswordField";

export default function RecoveryForm({ mode }: { mode: "request" | "reset" }) {
  const resetting = mode === "reset";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (resetting && (password.length < 8 || password.length > 255)) {
      setError("Use between 8 and 255 characters for your password.");
      return;
    }
    if (resetting && password !== confirm) {
      setError("Your passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(resetting ? "/api/auth/reset-password" : "/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resetting ? { token: window.location.hash.slice(1), password } : { email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Please try again.");
        return;
      }
      if (resetting) {
        window.history.replaceState(window.history.state, "", window.location.pathname);
        setPassword("");
        setConfirm("");
      }
      setDone(true);
    } catch {
      setError("Could not complete your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <section className="tk-card w-full max-w-[420px] space-y-5 p-8">
        <h1 className="text-2xl font-semibold text-ink">
          {resetting ? "Choose a new password" : "Forgot your password?"}
        </h1>
        {done ? (
          <p role="status" className="text-sm text-muted">
            {resetting ? "Your password has been updated. You can sign in now."
              : "If this email belongs to an account with a password, check your inbox for a reset link. It expires in 30 minutes."}
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            {resetting ? (
              <>
                <PasswordField label="New password" placeholder="At least 8 characters" value={password}
                  autoComplete="new-password" onChange={setPassword} disabled={busy} />
                <PasswordField label="Confirm new password" placeholder="Enter your new password again" value={confirm}
                  autoComplete="new-password" onChange={setConfirm} disabled={busy} />
              </>
            ) : (
              <>
                <p className="text-sm text-muted">Enter the email you use for Trackit to request a reset link.</p>
                <label className="flex flex-col gap-2 text-sm font-medium text-ink">
                  Email address
                  <input type="email" autoComplete="email" required maxLength={255} className="tk-input"
                    value={email} onChange={(event) => setEmail(event.target.value)} disabled={busy} />
                </label>
              </>
            )}
            {error && <p role="alert" className="tk-error">{error}</p>}
            <button className="tk-btn-primary" type="submit" disabled={busy}>
              {busy ? "Please wait…" : resetting ? "Save new password" : "Send reset link"}
            </button>
            {resetting && <Link href="/forgot-password" className="text-sm text-accent">Request a new link</Link>}
          </form>
        )}
        <Link href="/" className="inline-block text-sm text-accent hover:underline">Back to sign in</Link>
      </section>
    </main>
  );
}
