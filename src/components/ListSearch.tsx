"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { listQuery } from "@/lib/pagination";
import { SearchIcon } from "@/components/icons";

export default function ListSearch({ query, label }: { query: string; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="relative w-64 min-w-0 max-w-full">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        aria-label={label}
        className="h-9 w-full rounded-lg border border-white/15 bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent"
        type="search"
        placeholder={label}
        defaultValue={query}
        onChange={(event) => {
          const value = event.currentTarget.value.trim();
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            router.replace(pathname + listQuery(value), { scroll: false });
          }, 250);
        }}
      />
    </div>
  );
}
