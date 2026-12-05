"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export default function UpiIdEditor({ initialId }: { initialId: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialId);
  const [savedId, setSavedId] = useState(initialId);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const nextId = value.trim();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || nextId === savedId) return;

    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/mobile/profile/upi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upi_id: nextId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not save your UPI ID.");
        return;
      }
      const updatedId = data.upi_id ?? "";
      setValue(updatedId);
      setSavedId(updatedId);
      setMessage(updatedId ? "UPI ID saved." : "UPI ID removed.");
      router.refresh();
    } catch {
      setError("Could not save your UPI ID. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="tk-card p-6 sm:p-8">
      <h2 className="text-xl font-semibold text-ink"><label htmlFor="profile-upi">UPI ID</label></h2>
      <p className="mt-1 text-sm text-muted" id="upi-hint">
        Group members can scan a QR code to pay you at this address.
      </p>
      <form className="mt-5 flex flex-col gap-3" onSubmit={save}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="profile-upi"
            className="tk-input sm:max-w-md"
            aria-describedby="upi-hint"
            aria-invalid={error ? true : undefined}
            autoCapitalize="none"
            spellCheck={false}
            maxLength={255}
            placeholder="name@bank"
            value={value}
            disabled={isSaving}
            onChange={(event) => {
              setValue(event.target.value);
              setError("");
              setMessage("");
            }}
          />
          <button className="tk-btn-primary shrink-0" type="submit" disabled={isSaving || nextId === savedId}>
            {isSaving ? "Saving..." : savedId && !nextId ? "Remove UPI ID" : "Save UPI ID"}
          </button>
        </div>
        {error && <p className="tk-error" role="alert">{error}</p>}
        {message && <p className="text-sm text-pos" role="status">{message}</p>}
      </form>
    </section>
  );
}
