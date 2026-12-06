import type { RowDataPacket } from "mysql2";
import { getCurrentUser } from "@/lib/currentUser";
import { getGroupSummaries } from "@/lib/groupSummaries";
import { db } from "@/lib/db";

export async function GET() {
  const viewer=await getCurrentUser();
  if (!viewer) return Response.json({error:"Sign in again"},{status:401});
  const [profile]=await db.query<RowDataPacket[]>("SELECT id,username,name,email,image,upi_id,created_at,(password_hash IS NOT NULL) AS hasPassword FROM users WHERE id=?",[viewer.id]);
  const [invitations]=await db.execute<RowDataPacket[]>(
    `SELECT i.id, g.name AS groupName, u.username AS inviter
     FROM invitations i
     JOIN user_groups g ON g.id = i.group_id
     JOIN users u ON u.id = i.inviter_id
     WHERE i.recipient_id = ? AND i.status = 'pending' ORDER BY i.id DESC`,
    [viewer.id],
  );
  const [counts] = await db.query<RowDataPacket[]>("SELECT COUNT(*) AS total FROM group_members WHERE user_id = ?", [viewer.id]);
  return Response.json({user:profile[0],invitations,groupCount:Number(counts[0].total),groups:await getGroupSummaries(viewer.email,6)}, {headers:{"Cache-Control":"private, no-store"}});
}
