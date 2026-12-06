"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useRef, useState } from "react";

import { PlusIcon } from "@/components/icons";
import ModalShell from "@/components/ModalShell";

export default function CreateGroupButton() {
  const router = useRouter();
  const trigger = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const groupName = name.trim();

    if (!groupName) {
      setError("Enter a group name.");
      return;
    }

    setError("");
    setIsCreating(true);

    try {
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: groupName }),
      });

      const data: { groupId?: number; error?: string } = await response.json();

      if (!response.ok || !data.groupId) {
        setError(data.error ?? "Could not create the group.");
        return;
      }

      setIsOpen(false);
      router.push(`/groups/${data.groupId}`);
    } catch {
      setError("Could not create the group. Please try again.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label="Create group"
        aria-haspopup="dialog"
        title="Create group"
        className="tk-btn-primary fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 size-14 !rounded-full !p-0 shadow-lg sm:right-8"
        onClick={() => {
          setName("");
          setError("");
          setIsOpen(true);
        }}
      >
        <PlusIcon className="text-2xl" />
      </button>
      {isOpen && (
        <ModalShell
          title="Create group"
          size="sm"
          busy={isCreating}
          onClose={() => {
            setIsOpen(false);
            trigger.current?.focus();
          }}
        >
          <form className="flex flex-col gap-4" onSubmit={createGroup}>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Group name
              <input
                autoFocus
                className="tk-input"
                name="name"
                type="text"
                value={name}
                maxLength={255}
                required
                disabled={isCreating}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            {error && <p className="tk-error" role="alert">{error}</p>}
            <button className="tk-btn-primary" type="submit" disabled={isCreating || !name.trim()}>
              {isCreating ? "Creating..." : "Create group"}
            </button>
          </form>
        </ModalShell>
      )}
    </>
  );
}
