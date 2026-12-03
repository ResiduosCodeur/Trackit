import type { ResultSetHeader } from "mysql2";
import { getCurrentUser } from "@/lib/currentUser";
import { db } from "@/lib/db";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorised" }, { status: 401 });

  const invitationId = Number((await params).id);
  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0 ||
      (status !== "accepted" && status !== "declined")) {
    return Response.json({ error: "Invalid invitation response." }, { status: 400 });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute<ResultSetHeader>(
      `UPDATE invitations SET status = ?, responded_at = CURRENT_TIMESTAMP
       WHERE id = ? AND recipient_id = ? AND status = 'pending'`,
      [status, invitationId, user.id],
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return Response.json({ error: "This invitation is no longer pending." }, { status: 404 });
    }
    if (status === "accepted") {
      await connection.execute(
        `INSERT INTO group_members (group_id, user_id)
         SELECT group_id, recipient_id FROM invitations WHERE id = ?`,
        [invitationId],
      );
    }
    await connection.commit();
    return Response.json({ status });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    return Response.json({ error: "Could not save your response." }, { status: 500 });
  } finally {
    connection.release();
  }
}
