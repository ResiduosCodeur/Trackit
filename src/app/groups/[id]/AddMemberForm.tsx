"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useId, useState } from "react";

interface Candidate {
  id: number;
  username: string;
}

export default function AddMemberForm({
  groupId,
  onDone,
}: {
  groupId: number;
  onDone?: () => void;
}) {
  const router = useRouter();
  const listId = useId();
  const [input, setInput] = useState("");
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [open, setOpen] = useState(true);
  const [active, setActive] = useState(-1);
  const [results, setResults] = useState<Candidate[]>([]);
  const [searchStatus, setSearchStatus] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const query = input.trim();
  const prefix = query.replace(/^@/, "");
  const searching = open && !selected && !!prefix && !prefix.includes("@");

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/groups/${groupId}/members?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const matches: Candidate[] = await response.json();
        if (controller.signal.aborted) return;
        setResults(matches);
        setSearchStatus(matches.length ? "" : "No matching members found.");
      } catch {
        if (!controller.signal.aborted) setSearchStatus("Could not load suggestions.");
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [groupId, query, searching]);

  function select(candidate: Candidate) {
    setSelected(candidate);
    setInput(`@${candidate.username}`);
    setOpen(false);
    setActive(-1);
    setError("");
  }

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isAdding) return;
    if (!selected && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query)) {
      setError("Choose a username from the suggestions or enter an email address.");
      return;
    }

    setError("");
    setMessage("");
    setIsAdding(true);

    try {
      const response = await fetch(`/api/groups/${groupId}/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(selected ? { userId: selected.id } : { email: query }),
      });

      const data: { error?: string } = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not send the invitation.");
        return;
      }

      setInput("");
      setSelected(null);
      setResults([]);
      setMessage(`Invitation sent to ${query}.`);
      router.refresh();
    } catch {
      setError("Could not send the invitation. Please try again.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={addMember}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <input
            className="tk-input"
            aria-label="Username or email"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={searching && results.length > 0}
            aria-controls={listId}
            aria-activedescendant={searching && results[active] ? `${listId}-${active}` : undefined}
            value={input}
            maxLength={255}
            placeholder="Username or email"
            autoComplete="off"
            autoFocus
            disabled={isAdding}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onChange={(event) => {
              setInput(event.target.value);
              setSelected(null);
              setResults([]);
              setActive(-1);
              setSearchStatus("");
              setOpen(true);
              setError("");
              setMessage("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                setActive(-1);
              } else if (results.length && !selected && ["ArrowDown", "ArrowUp"].includes(event.key)) {
                event.preventDefault();
                setOpen(true);
                setActive(event.key === "ArrowDown" ? (active + 1) % results.length :
                  active <= 0 ? results.length - 1 : active - 1);
              } else if (event.key === "Enter" && searching && results[active]) {
                event.preventDefault();
                select(results[active]);
              }
            }}
          />
          <ul id={listId} role="listbox" aria-label="Matching usernames"
            hidden={!searching || !results.length}
            className="absolute z-20 mt-1 w-full rounded-xl border border-white/10 bg-surface-2 p-1 shadow-xl">
            {results.map((candidate, index) => (
              <li key={candidate.id} id={`${listId}-${index}`} role="option"
                aria-selected={active === index}
                className={`cursor-pointer truncate rounded-lg px-3 py-2 text-sm text-ink hover:bg-white/10 ${active === index ? "bg-white/10" : ""}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(candidate)}>
                @{candidate.username}
              </li>
            ))}
          </ul>
          {searching && searchStatus && <p className="mt-1 text-sm text-muted" role="status">{searchStatus}</p>}
        </div>
        <div className="flex gap-2">
          <button
            className="tk-btn-primary flex-1 sm:flex-none"
            type="submit"
            disabled={isAdding || !query}
          >
            {isAdding ? "Sending..." : "Send invitation"}
          </button>
          {onDone ? (
            <button className="tk-btn-ghost" type="button" onClick={onDone}>
              Close
            </button>
          ) : null}
        </div>
      </div>
      {error ? (
        <p className="tk-error" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="tk-success" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
