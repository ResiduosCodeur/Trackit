"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

import { SettleIcon } from "@/components/CategoryIcon";
import ModalShell from "@/components/ModalShell";

interface Props {
  groupId: number;
  /** The other person in the settlement */
  counterparty: { userId: number; name: string; email: string };
  /**
   * "pay":     the current user owes `counterparty` and is paying them.
   * "receive": `counterparty` owes the current user and has paid them.
   */
  direction: "pay" | "receive";
  payeeUpiId?: string | null;
  /** Pre-fill with the outstanding amount */
  suggestedAmount: number;
}

export default function SettleUpModal({
  groupId,
  counterparty,
  direction,
  payeeUpiId,
  suggestedAmount,
}: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState(suggestedAmount.toFixed(2));
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const validAmount = /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) > 0 && Number(amount) <= 99_999_999.99;
  const paymentUri = isOpen && direction === "pay" && payeeUpiId && validAmount
    ? `upi://pay?pa=${encodeURIComponent(payeeUpiId)}&pn=${encodeURIComponent(counterparty.name)}&am=${Number(amount).toFixed(2)}&cu=INR`
    : null;

  function openModal() {
    setAmount(suggestedAmount.toFixed(2));
    setError("");
    setIsOpen(true);
  }

  function closeModal() {
    if (!isSaving) setIsOpen(false);
  }

  async function settle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validAmount) {
      setError("Enter a positive amount up to ₹99,999,999.99 with at most two decimal places.");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      const response = await fetch("/api/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(direction === "pay"
            ? { receiverId: counterparty.userId }
            : { payerId: counterparty.userId }),
          amount,
          groupId,
        }),
      });

      const data: { error?: string } = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not record the settlement.");
        return;
      }

      setIsOpen(false);
      router.refresh();
    } catch {
      setError("Could not record the settlement. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <button className="tk-btn-soft" type="button" onClick={openModal}>
        Settle up
      </button>

      {isOpen ? (
        <ModalShell
          title="Settle up"
          size="sm"
          icon={<SettleIcon size={48} />}
          busy={isSaving}
          onClose={closeModal}
        >
          <p className="mb-5 text-sm text-muted">
            {direction === "pay" ? "Recording a payment to" : "Recording a payment received from"}{" "}
            <span className="font-medium text-ink">{counterparty.name}</span> ({counterparty.email})
          </p>

          <form className="flex flex-col gap-5" onSubmit={settle}>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-ink/85">Amount (₹)</span>
              <input
                className="tk-input !py-3"
                type="number"
                inputMode="decimal"
                value={amount}
                min="0.01"
                max="99999999.99"
                required
                step="0.01"
                placeholder="0.00"
                autoFocus
                disabled={isSaving}
                onChange={(event) => setAmount(event.target.value)}
              />
            </label>

            {paymentUri ? (
              <figure className="flex flex-col items-center gap-3 text-center [@media(hover:none)_and_(pointer:coarse)]:hidden">
                <QRCodeSVG value={paymentUri} size={208} marginSize={4} level="M"
                  role="img" title={`Pay ₹${Number(amount).toFixed(2)} to ${counterparty.name} via UPI`} />
                <figcaption className="text-sm text-muted">
                  Scan with your UPI app to pay <span className="break-all font-medium text-ink">{payeeUpiId}</span>.
                  {" "}Record the payment here once it succeeds.
                </figcaption>
              </figure>
            ) : direction === "pay" && !payeeUpiId ? (
              <p className="text-sm text-muted">
                {counterparty.name} hasn’t added a UPI ID. You can still record a payment made another way.
              </p>
            ) : null}

            {error ? (
              <p className="tk-error" role="alert">
                {error}
              </p>
            ) : null}

            {paymentUri && !isSaving && (
              <div className="hidden flex-col gap-2 [@media(hover:none)_and_(pointer:coarse)]:flex">
                <a className="tk-btn-soft gap-2 !py-3" href={paymentUri}>
                  <Image src="/images/upi.png" alt="" width={40} height={24} className="h-6 w-10 object-contain" />
                  Pay with UPI app
                </a>
                <p className="text-center text-sm text-muted">
                  Pay <span className="break-all font-medium text-ink">{payeeUpiId}</span>, then return here to record the payment once it succeeds.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-white/8 pt-5 sm:flex sm:justify-center">
              <button
                className="tk-btn bg-white/6 text-ink hover:bg-white/10 !py-3 sm:min-w-28"
                type="button"
                disabled={isSaving}
                onClick={closeModal}
              >
                Cancel
              </button>
              <button className="tk-btn-primary !py-3 sm:min-w-40" type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Record payment"}
              </button>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </>
  );
}
