import Link from "next/link";
import { redirect } from "next/navigation";

import PageShell from "@/components/PageShell";
import { ArrowRightIcon } from "@/components/icons";
import { getPageUser } from "@/lib/currentUser";
import { getGroupSummaries } from "@/lib/groupSummaries";
import CreateGroupButton from "./CreateGroupButton";
import GroupCard from "./GroupCard";
import Greeting from "./Greeting";

const DASHBOARD_GROUP_LIMIT = 6;

export default async function Dashboard() {
  const viewer = await getPageUser();

  if (!viewer) {
    redirect("/");
  }

  const groups = await getGroupSummaries(viewer.email, DASHBOARD_GROUP_LIMIT);

  return (
    <PageShell>
      {/* Greeting */}
      <section>
        <p className="text-xl text-muted sm:text-2xl">
          <span suppressHydrationWarning>
            <Greeting />
          </span>
        </p>
        <h1 className="mt-1 flex items-center gap-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          {viewer.name || "there"}
        </h1>
        <p className="mt-2 text-muted sm:text-lg">
          Keep track of shared expenses, all in one place.
        </p>
      </section>

      {/* Recent groups */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Recent groups</h2>
          <Link
            href="/groups"
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-ink/90 transition-colors hover:border-accent/50 hover:text-ink"
          >
            All groups
            <ArrowRightIcon className="text-base" />
          </Link>
        </div>

        {groups.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <li key={group.id}>
                <GroupCard group={group} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/15 bg-surface p-8 text-center">
            <p className="text-sm text-muted">
              No groups yet. Use the + button to create your first group.
            </p>
          </div>
        )}
      </section>
      <CreateGroupButton />
    </PageShell>
  );
}
