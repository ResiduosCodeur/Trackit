import { getServerSession } from "next-auth";
import type { ResultSetHeader } from "mysql2";

import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string; settlementId: string }> };

export function PATCH(request: Request, context: RouteContext) {
  return changeSettlement(request, context, "edit");
}

export function DELETE(request: Request, context: RouteContext) {
  return changeSettlement(request, context, "delete");
}

async function changeSettlement(request: Request, { params }: RouteContext, action: "edit" | "delete") {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorised" }, { status: 401 });
    }

    const paramsValue = await params;
    const groupId = Number(paramsValue.id);
    const settlementId = Number(paramsValue.settlementId);
    if (!Number.isSafeInteger(groupId) || groupId <= 0 ||
        !Number.isSafeInteger(settlementId) || settlementId <= 0) {
      return Response.json({ error: "Invalid group or settlement ID" }, { status: 400 });
    }

    const editing = action === "edit";
    let amount: string | undefined;
    if (editing) {
      const body = await request.json().catch(() => null);
      if (typeof body?.amount !== "string" || !/^\d+(\.\d{1,2})?$/.test(body.amount) ||
          Number(body.amount) <= 0 || Number(body.amount) > 99999999.99) {
        return Response.json({ error: "Enter a positive amount up to 99,999,999.99 with at most two decimal places" }, { status: 400 });
      }
      amount = Number(body.amount).toFixed(2);
    }

    const [result] = await db.query<ResultSetHeader>(
      `${editing ? "UPDATE settlements s" : "DELETE s FROM settlements s"}
       JOIN group_members m ON m.group_id = ? AND m.user_id IN (s.payer_id, s.receiver_id)
       JOIN users viewer ON viewer.id = m.user_id
       ${editing ? "SET s.amount = ?" : ""}
       WHERE s.id = ? AND viewer.email = ?
         AND (s.group_id = m.group_id OR (
           s.group_id IS NULL
           AND EXISTS (SELECT 1 FROM group_members WHERE group_id = m.group_id AND user_id = s.payer_id)
           AND EXISTS (SELECT 1 FROM group_members WHERE group_id = m.group_id AND user_id = s.receiver_id)
         ))`,
      [groupId, ...(amount ? [amount] : []), settlementId, session.user.email],
    );

    if (!result.affectedRows) {
      return Response.json({ error: "Settlement not found or unavailable" }, { status: 404 });
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error(error);
    return Response.json({ error: `Could not ${action} settlement` }, { status: 500 });
  }
}
