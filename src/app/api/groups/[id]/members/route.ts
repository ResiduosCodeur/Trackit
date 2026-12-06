import { getServerSession } from "next-auth";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { accessErrorResponse, getGroupAccess } from "@/lib/groupAccess";

interface UserId extends RowDataPacket {
  id: number;
}

type MemberRouteContext = { params: Promise<{ id: string }> };

async function authorizeMemberAdd({ params }: MemberRouteContext) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { id } = await params;
  const groupId = Number(id);

  if (!Number.isInteger(groupId) || groupId <= 0) {
    return Response.json({ error: "Invalid group ID" }, { status: 400 });
  }

  const access = await getGroupAccess(groupId, session.user.email);

  if (typeof access === "string") {
    return accessErrorResponse(access);
  }

  if (!access.isCreator && !access.allowMemberAdd) {
    return Response.json(
      { error: "Only the group leader can invite people" },
      { status: 403 },
    );
  }

  return { groupId, inviterId: access.userId };
}

export async function GET(request: Request, context: MemberRouteContext) {
  try {
    const access = await authorizeMemberAdd(context);
    if (access instanceof Response) return access;
    const { groupId } = access;

    const prefix = new URL(request.url).searchParams.get("q")?.trim().replace(/^@/, "");
    if (!prefix || prefix.length > 50) return Response.json([]);

    const pattern = prefix.replace(/[!%_]/g, "!$&") + "%";
    const [matches] = await db.query<RowDataPacket[]>(
      `SELECT u.id, u.username
       FROM users u
       WHERE LOWER(u.username) LIKE LOWER(?) ESCAPE '!'
         AND u.email <> CONCAT('deleted-', u.id, '@deleted.invalid')
         AND NOT EXISTS (
           SELECT 1 FROM group_members gm WHERE gm.group_id = ? AND gm.user_id = u.id
         )
         AND NOT EXISTS (
           SELECT 1 FROM invitations WHERE group_id = ? AND recipient_id = u.id AND status = 'pending'
         )
       ORDER BY u.username LIMIT 6`,
      [pattern, groupId, groupId],
    );
    return Response.json(matches, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not search for members" }, { status: 500 });
  }
}

export async function POST(request: Request, context: MemberRouteContext) {
  try {
    const access = await authorizeMemberAdd(context);
    if (access instanceof Response) return access;
    const { groupId, inviterId } = access;

    const body = await request.json();
    const userId = body?.userId;
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    if (userId !== undefined && (!Number.isSafeInteger(userId) || userId <= 0)) {
      return Response.json({ error: "Invalid member ID" }, { status: 400 });
    }
    if (!userId && (!email || email.length > 255)) {
      return Response.json({ error: "Select a member or enter a valid email" }, { status: 400 });
    }

    const [users] = await db.query<UserId[]>(
      userId ? "SELECT id FROM users WHERE id = ? AND email <> CONCAT('deleted-', id, '@deleted.invalid')" : "SELECT id FROM users WHERE email = ? AND email <> CONCAT('deleted-', id, '@deleted.invalid') LIMIT 1",
      [userId ?? email],
    );

    if (users.length === 0) {
      return Response.json(
        { error: userId ? "This account is no longer available" : "No Trackit user was found with that email" },
        { status: 404 },
      );
    }

    const [result] = await db.query<ResultSetHeader>(
      `
        INSERT INTO invitations (group_id, inviter_id, recipient_id)
        SELECT ?, ?, ? WHERE NOT EXISTS (
          SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?
        )
      `,
      [groupId, inviterId, users[0].id, groupId, users[0].id],
    );

    if (result.affectedRows === 0) {
      return Response.json(
        { error: "That user is already a member of this group" },
        { status: 409 },
      );
    }

    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY") {
      return Response.json({ error: "This person already has a pending invitation." }, { status: 409 });
    }
    console.error(error);

    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
