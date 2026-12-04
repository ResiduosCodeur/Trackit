import Link from "next/link";
import Pagination from "@/components/Pagination";
import ListSearch from "@/components/ListSearch";
import { listQuery, readPage, readQuery, type PageSearch } from "@/lib/pagination";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { GroupIcon } from "@/components/CategoryIcon";
import PageShell from "@/components/PageShell";
import { ArrowRightIcon } from "@/components/icons";
import { authOptions } from "@/lib/auth";
import { getGroupList } from "@/lib/groupSummaries";
import CreateGroupButton from "../dashboard/CreateGroupButton";

export default async function GroupsPage({ searchParams }: { searchParams: PageSearch }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/");
  }

  const page = await readPage(searchParams);
  const query = await readQuery(searchParams);
  const { groups, hasNext } = await getGroupList(session.user.email, page, query);
  if (page > 1 && !groups.length) redirect("/groups" + listQuery(query));

  return (
    <PageShell>

      <section className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-5xl">Create Group</h1>
        <div className="tk-card p-6">
          <CreateGroupButton variant="compact" />
        </div>
      </section>

      <div className="flex items-center justify-between gap-3">
        <h2 className="shrink-0 text-2xl font-semibold tracking-tight text-ink sm:text-5xl">
          Your groups
        </h2>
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
          <p className="text-sm text-muted">{query ? "No groups match your search." : "No groups yet. Create one above to get started."}</p>
        </div>
      )}
      <Pagination page={page} hasNext={hasNext} section="groups" query={query} />
    </PageShell>
  );
}
