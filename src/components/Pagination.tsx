import Link from "next/link";
import { listQuery } from "@/lib/pagination";

export default function Pagination({ page, hasNext, section, query }: {
  page: number;
  hasNext: boolean;
  section: string;
  query: string;
}) {
  if (page === 1 && !hasNext) return null;

  return (
    <nav aria-label={`${section} pages`} className="flex items-center justify-center gap-4 py-2 text-sm">
      {page > 1 && <Link className="tk-btn-outline" href={`${listQuery(query, page - 1) || "?page=1"}#${section}`}>Previous</Link>}
      <span aria-current="page" className="text-muted">Page {page}</span>
      {hasNext && <Link className="tk-btn-outline" href={`${listQuery(query, page + 1)}#${section}`}>Next</Link>}
    </nav>
  );
}
