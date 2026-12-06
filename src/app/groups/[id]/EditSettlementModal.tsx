"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SettleIcon } from "@/components/CategoryIcon";
import ModalShell from "@/components/ModalShell";
import { ChevronRightIcon } from "@/components/icons";

interface Props {
  groupId: number;
  settlementId: number;
  amount: string;
  description: string;
  children: ReactNode;
}

export default function EditSettlementModal({ groupId, settlementId, amount, description, children }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draftAmount, setDraftAmount] = useState(amount);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function openEditor() {
    setDraftAmount(amount);
    setConfirmDelete(false);
    setError("");
    setOpen(true);
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/groups/${groupId}/settlements/${settlementId}`,
        confirmDelete ? { method: "DELETE" } : {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: draftAmount }),
        },
      );
      if (!response.ok) {
        const body = await response.json();
        setError(body.error || "Could not update the settlement.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Could not update the settlement. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Edit settlement: ${description}`}
        className="tk-card group flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:border-accent/40 hover:bg-surface-2 sm:gap-4 sm:px-5"
        onClick={openEditor}
      >
        {children}
        <ChevronRightIcon className="shrink-0 text-xl text-ink/70 transition-colors group-hover:text-accent" />
      </button>
      {open && (
        <ModalShell title={confirmDelete ? "Delete settlement?" : "Edit settlement"} icon={<SettleIcon size={48} />} busy={busy} onClose={() => setOpen(false)}>
          <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <p className="text-sm text-muted">{description}</p>
            {confirmDelete ? (
              <p>Delete the recorded settlement of ₹{amount} and update the balances?</p>
            ) : (
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-ink/85">Amount (₹)</span>
                <input
                  className="tk-input !py-3"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="99999999.99"
                  step="0.01"
                  required
                  autoFocus
                  value={draftAmount}
                  disabled={busy}
                  onChange={(event) => setDraftAmount(event.target.value)}
                />
              </label>
            )}
            {error && <p role="alert" className="tk-error">{error}</p>}
            <div className={`gap-3 border-t border-white/8 pt-5 ${confirmDelete
              ? "grid grid-cols-2 sm:flex sm:items-center sm:justify-end"
              : "flex flex-wrap items-center justify-end"}`}>
              {confirmDelete ? (
                <>
                  <button className="tk-btn-soft" type="button" disabled={busy} onClick={() => { setConfirmDelete(false); setError(""); }}>
                    Cancel
                  </button>
                  <button className="tk-btn bg-neg text-white" type="submit" disabled={busy}>
                    {busy ? "Deleting..." : "Confirm delete"}
                  </button>
                </>
              ) : (
                <>
                  <button className="tk-btn mr-auto text-neg hover:bg-neg/10" type="button" disabled={busy} onClick={() => { setConfirmDelete(true); setError(""); }}>
                    Delete settlement
                  </button>
                  <button className="tk-btn-primary" type="submit" disabled={busy}>
                    {busy ? "Saving..." : "Save changes"}
                  </button>
                </>
              )}
            </div>
          </form>
        </ModalShell>
      )}
    </>
  );
}
