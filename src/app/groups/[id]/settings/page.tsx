import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";

import { GroupIcon } from "@/components/CategoryIcon";
import PageShell from "@/components/PageShell";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import DeleteGroupButton from "./DeleteGroupButton";
import GroupNameCard from "./GroupNameCard";
import GroupPermissions from "./GroupPermissions";
import LeaveGroupButton from "./LeaveGroupButton";
import SettingsMembers from "./SettingsMembers";
import ShareGroupLink from "./ShareGroupLink";
import { groupInviteToken } from "@/lib/groupInviteLink";
import { PAGE_SIZE, readPage, type PageSearch } from "@/lib/pagination";

interface Group extends RowDataPacket {
  id: number;
  name: string;
  created_by: number;
  viewerId: number;
  memberCount: number;
  successorName: string | null;
  allow_member_rename: number;
  allow_member_add: number;
}

interface GroupMember extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  image: string | null;
}

export default async function GroupSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageSearch;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/");
  }

  const { id } = await params;
  const groupId = Number(id);

  if (!Number.isInteger(groupId) || groupId <= 0) {
    notFound();
  }

  // Only members can see a group's settings
  const [groups] = await db.query<Group[]>(
    `
      SELECT user_groups.id, user_groups.name, user_groups.created_by,
        user_groups.allow_member_rename, user_groups.allow_member_add, viewer.id AS viewerId,
        (SELECT COUNT(*) FROM group_members m WHERE m.group_id = user_groups.id) AS memberCount,
        (SELECT u.username FROM group_members m JOIN users u ON u.id = m.user_id
         WHERE m.group_id = user_groups.id AND m.user_id <> user_groups.created_by
         ORDER BY m.user_id LIMIT 1) AS successorName
      FROM user_groups
      INNER JOIN group_members ON group_members.group_id = user_groups.id
      INNER JOIN users AS viewer ON viewer.id = group_members.user_id
      WHERE user_groups.id = ? AND viewer.email = ?
      LIMIT 1
    `,
    [groupId, session.user.email],
  );

  const group = groups[0];

  if (!group) {
    notFound();
  }

  const page = await readPage(searchParams);
  if (page > Math.ceil(group.memberCount / PAGE_SIZE)) redirect(`/groups/${groupId}/settings#members`);
  const [members] = await db.query<GroupMember[]>(
    `
      SELECT users.id, users.username AS name, users.email, users.image
      FROM group_members
      INNER JOIN users ON users.id = group_members.user_id
      WHERE group_members.group_id = ?
      ORDER BY (users.id = ?) DESC, users.username, users.id LIMIT ? OFFSET ?
    `,
    [groupId, group.created_by, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );

  const isCreator = group.viewerId === group.created_by;
  const allowRename = Boolean(group.allow_member_rename);
  const allowAdd = Boolean(group.allow_member_add);

  return (
    <PageShell>

      <header className="flex items-center gap-4 sm:gap-5">
        <GroupIcon size={72} />
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Group settings
          </h1>
          <p className="mt-1 truncate text-lg text-muted">{group.name}</p>
        </div>
      </header>

      <div className="tk-card divide-y divide-white/8">
        <GroupNameCard groupId={group.id} name={group.name} canEdit={isCreator || allowRename} />
        {(isCreator || allowAdd) && <ShareGroupLink path={`/join/${groupInviteToken(group.id)}`} />}
      </div>

      {isCreator ? (
        <GroupPermissions
          groupId={group.id}
          allowMemberRename={allowRename}
          allowMemberAdd={allowAdd}
        />
      ) : null}

      <SettingsMembers
        key={page}
        page={page}
        memberCount={group.memberCount}
        groupId={group.id}
        members={members.map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          image: m.image,
        }))}
        creatorId={group.created_by}
        currentUserId={group.viewerId}
        canAdd={isCreator || allowAdd}
      />

      <div className="grid gap-3 sm:grid-cols-2">
          <LeaveGroupButton
            groupId={group.id}
            groupName={group.name}
            userId={group.viewerId}
            note={
              isCreator
                ? group.successorName
                  ? `You're the group leader. ${group.successorName} will become the new leader when you leave.`
                  : "You're the only member, so leaving will delete the group and its expenses."
                : undefined
            }
          />
          <DeleteGroupButton
            groupId={group.id}
            groupName={group.name}
            disabled={!isCreator}
          />
      </div>
    </PageShell>
  );
}
