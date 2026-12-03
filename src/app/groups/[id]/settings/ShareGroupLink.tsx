"use client";

import { useState } from "react";

export default function ShareGroupLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState("");

  async function copyLink() {
    const url = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setFallback(url);
    }
  }

  return (
    <section className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Group invite link</h2>
      <p className="mb-3 mt-1 text-sm text-muted">Anyone with this link can sign in and join the group.</p>
      <button type="button" className="tk-btn-outline" onClick={copyLink}>Copy invite link</button>
      {copied && <span role="status" className="ml-3 text-sm text-muted">Link copied</span>}
      {fallback && <input className="tk-input mt-3" readOnly aria-label="Group invite link to copy"
        value={fallback} onFocus={(event) => event.target.select()} />}
    </section>
  );
}
