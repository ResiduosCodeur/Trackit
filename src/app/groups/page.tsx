import Link from "next/link";
import Pagination from "@/components/Pagination";
import ListSearch from "@/components/ListSearch";
import { listQuery, readPage, readQuery, type PageSearch } from "@/lib/pagination";
import { redirect } from "next/navigation";

import { GroupIcon } from "@/components/CategoryIcon";
import PageShell from "@/components/PageShell";
import { ArrowRightIcon } from "@/components/icons";
import { getPageUser } from "@/lib/currentUser";
import { getGroupCount, getGroupList } from "@/lib/groupSummaries";
import CreateGroupButton from "../dashboard/CreateGroupButton";

export default async function GroupsPage({ searchParams }: { searchParams: PageSearch }) {
  const viewer = await getPageUser();

  if (!viewer) {
    redirect("/");
  }

  const page = await readPage(searchParams);
  const query = await readQuery(searchParams);
  const [{ groups, hasNext }, groupCount] = await Promise.all([
    getGroupList(viewer.email, page, query),
    getGroupCount(viewer.id),
  ]);
  if (page > 1 && !groups.length) redirect("/groups" + listQuery(query));

  return (
    <PageShell>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-5xl">Your groups</h1>
          <span className="rounded-full border border-white/8 bg-surface px-3 py-1 text-sm text-muted">
            {groupCount} {groupCount === 1 ? "group" : "groups"}
          </span>
        </div>
        <ListSearch query={query} label="Search groups by name" />
      </div>
      {groups.length > 0 ? (
        <ul id="groups" className="flex flex-col gap-3">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                href={`/groups/${group.id}`}
                className="group tk-card flex items-center gap-4 p-4 transition-colors hover:border-accent/40 hover:bg-surface-2 sm:px-5"
              >
                <GroupIcon size={52} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-semibold text-ink">{group.name}</p>
                  <p className="text-sm text-muted">
                    {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
                  </p>
                </div>
                <span className="flex size-10 items-center justify-center rounded-full bg-white/6 text-lg text-ink/80 transition-colors group-hover:bg-accent-strong group-hover:text-white">
                  <ArrowRightIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/15 bg-surface p-8 text-center">
          <p className="text-sm text-muted">{query ? "No groups match your search." : "No groups yet. Use the + button to create your first group."}</p>
        </div>
      )}
      <Pagination page={page} hasNext={hasNext} section="groups" query={query} />
      <CreateGroupButton />
    </PageShell>
  );
}
