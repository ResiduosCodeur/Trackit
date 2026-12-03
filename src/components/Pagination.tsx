import Link from "next/link";

export default function Pagination({ page, hasNext, section }: {
  page: number;
  hasNext: boolean;
  section: string;
}) {
  if (page === 1 && !hasNext) return null;

  return (
    <nav aria-label={`${section} pages`} className="flex items-center justify-center gap-4 py-2 text-sm">
      {page > 1 && <Link className="tk-btn-outline" href={`?page=${page - 1}#${section}`}>Previous</Link>}
      <span aria-current="page" className="text-muted">Page {page}</span>
      {hasNext && <Link className="tk-btn-outline" href={`?page=${page + 1}#${section}`}>Next</Link>}
    </nav>
  );
}
