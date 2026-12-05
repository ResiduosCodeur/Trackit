import { notFound, redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";

import AuthForm from "@/app/AuthForm";
import { getPageUser } from "@/lib/currentUser";
import { db } from "@/lib/db";
import { invitedGroupId } from "@/lib/groupInviteLink";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const groupId = invitedGroupId(token);
  if (!groupId) notFound();

  const user = await getPageUser(token);
  const [groups] = await db.execute<RowDataPacket[]>(
    `SELECT g.name, m.user_id AS memberId FROM user_groups g
     LEFT JOIN group_members m ON m.group_id = g.id AND m.user_id = ?
     WHERE g.id = ?`,
    [user?.id ?? null, groupId],
  );
  if (!groups.length) notFound();
  if (groups[0].memberId) redirect(`/groups/${groupId}`);

  async function join() {
    "use server";
    const id = invitedGroupId(token);
    if (!id) notFound();
    const recipient = await getPageUser(token);
    if (!recipient) redirect(`/join/${token}`);

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [existing] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM user_groups WHERE id = ? FOR UPDATE", [id],
      );
      if (!existing.length) notFound();
      await connection.execute(
        `UPDATE invitations SET status = 'accepted', responded_at = CURRENT_TIMESTAMP
         WHERE group_id = ? AND recipient_id = ? AND status = 'pending'`,
        [id, recipient.id],
      );
      await connection.execute(
        `INSERT INTO group_members (group_id, user_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE user_id = ?`,
        [id, recipient.id, recipient.id],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    redirect(`/groups/${id}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-5 py-8">
      <h1 className="break-words text-3xl font-semibold">Join {groups[0].name}</h1>
      {user ? (
        <form action={join}>
          <button type="submit" className="tk-btn-primary">Join group</button>
        </form>
      ) : (
        <>
          <p className="text-muted">Sign in or create an account to join this group.</p>
          <AuthForm returnTo={`/join/${token}`} />
        </>
      )}
    </main>
  );
}
