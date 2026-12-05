import type { RowDataPacket } from "mysql2";
import { getCurrentUser } from "@/lib/currentUser";
import { invitedGroupId } from "@/lib/groupInviteLink";
import { db } from "@/lib/db";
type Context = {params:Promise<{token:string}>};
export async function GET(_: Request,{params}:Context) {
  const id=invitedGroupId((await params).token);
  if (!id) return Response.json({error:"Invalid invitation"},{status:404});
  const [rows]=await db.execute<RowDataPacket[]>("SELECT name FROM user_groups WHERE id=?",[id]);
  return rows.length ? Response.json(rows[0]) : Response.json({error:"Group no longer exists"},{status:404});
}
export async function POST(_: Request,{params}:Context) {
  const recipient=await getCurrentUser();
  if (!recipient) return Response.json({error:"Sign in again"},{status:401});
  const id=invitedGroupId((await params).token);
  if (!id) return Response.json({error:"Invalid invitation"},{status:404});
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [existing] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM user_groups WHERE id = ? FOR UPDATE", [id],
      );
      if (!existing.length) {
        await connection.rollback();
        return Response.json({error:"Group no longer exists"},{status:404});
      }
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
    return Response.json({groupId:id});
}
