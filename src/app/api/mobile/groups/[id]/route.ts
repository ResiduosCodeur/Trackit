import type { RowDataPacket } from "mysql2";
import { getCurrentUser } from "@/lib/currentUser";
import { db } from "@/lib/db";
import { historicalUsername } from "@/lib/username";
import { getGroupBalances } from "@/lib/balances";
import { detectSplit } from "@/lib/splits";
import { groupInviteToken } from "@/lib/groupInviteLink";
import { getGroupAccess, accessErrorResponse } from "@/lib/groupAccess";
import { PAGE_SIZE, readPage } from "@/lib/pagination";

interface Group extends RowDataPacket {
  id: number;
  name: string;
  created_at: Date;
  creator_name: string;
  creator_email: string;
}

interface GroupMember extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  image: string | null;
  upi_id: string | null;
}

interface Expense extends RowDataPacket {
  kind: "expense";
  id: number;
  description: string | null;
  amount: string;
  created_at: Date;
  payer_name: string;
  payer_id: number;
}

interface SettlementRow extends RowDataPacket {
  kind: "settlement";
  id: number;
  amount: string;
  created_at: Date;
  payer_id: number;
  payer_name: string;
  receiver_id: number;
  receiver_name: string;
}

interface SplitRow extends RowDataPacket {
  expense_id: number;
  user_id: number;
  amount_owed: string;
}

export async function GET(req: Request, { params }: { params: Promise<{id:string}> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({error:"Sign in again"},{status:401});
  const groupId = Number((await params).id);
  if (!Number.isSafeInteger(groupId) || groupId <= 0) return Response.json({error:"Invalid group"},{status:400});
  const access = await getGroupAccess(groupId,user.email);
  if (typeof access === "string") return accessErrorResponse(access);
  const search = new URL(req.url).searchParams;
  const query = search.get("q")?.trim() || "";
  const page = await readPage(Promise.resolve({page:search.get("page") ?? undefined}));
  const [groups] = await db.query<Group[]>(
    `
      SELECT
        user_groups.id,
        user_groups.name,
        user_groups.created_at,
        creator.username AS creator_name,
        creator.email AS creator_email
      FROM user_groups
      INNER JOIN users AS creator ON creator.id = user_groups.created_by
      INNER JOIN group_members ON group_members.group_id = user_groups.id
      INNER JOIN users AS viewer ON viewer.id = group_members.user_id
      WHERE user_groups.id = ? AND viewer.email = ?
      LIMIT 1
    `,
    [groupId, user.email],
  );

  const group = groups[0];

  if (!group) {
    return Response.json({error: "Group not found"}, {status: 404});
  }

  const [members] = await db.query<GroupMember[]>(
    `
      SELECT users.id, users.username AS name, users.email, users.image, users.upi_id
      FROM group_members
      INNER JOIN users ON users.id = group_members.user_id
      WHERE group_members.group_id = ?
      ORDER BY users.username
    `,
    [groupId],
  );



  const [logRows] = await db.query<(Expense | SettlementRow)[]>(
    `SELECT 'expense' AS kind, e.id, e.description, e.amount, e.created_at,
            e.paid_by AS payer_id, ${historicalUsername("payer")} AS payer_name,
            NULL AS receiver_id, NULL AS receiver_name
     FROM expenses e JOIN users payer ON payer.id = e.paid_by
     WHERE e.group_id = ? AND LOCATE(LOWER(?), LOWER(COALESCE(NULLIF(e.description, ''), 'Expense'))) > 0
     UNION ALL
     SELECT 'settlement', s.id, NULL, s.amount, s.created_at,
            s.payer_id, ${historicalUsername("payer")}, s.receiver_id, ${historicalUsername("receiver")}
     FROM settlements s
     JOIN users payer ON payer.id = s.payer_id
     JOIN users receiver ON receiver.id = s.receiver_id
     WHERE ? = '' AND (s.group_id = ? OR (
       s.group_id IS NULL
       AND s.payer_id IN (SELECT user_id FROM group_members WHERE group_id = ?)
       AND s.receiver_id IN (SELECT user_id FROM group_members WHERE group_id = ?)
     ))
     ORDER BY created_at DESC, kind, id DESC LIMIT ? OFFSET ?`,
    [groupId, query, query, groupId, groupId, groupId, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  const feed = logRows.slice(0, PAGE_SIZE);
  const expenseIds = feed.filter((row) => row.kind === "expense").map((row) => row.id);
  const [splitRows] = expenseIds.length ? await db.query<SplitRow[]>(
    "SELECT expense_id, user_id, amount_owed FROM expense_splits WHERE expense_id IN (?)",
    [expenseIds],
  ) : [[]];

  const splitsByExpense = new Map<
    number,
    { userId: number; amountOwed: string }[]
  >();
  for (const row of splitRows) {
    const list = splitsByExpense.get(row.expense_id) ?? [];
    list.push({ userId: row.user_id, amountOwed: row.amount_owed });
    splitsByExpense.set(row.expense_id, list);
  }

  const {debts, simplifiedDebts} = await getGroupBalances(groupId);
  return Response.json({group, members, access, debts, simplifiedDebts,
    invitePath: access.isCreator || access.allowMemberAdd ? "/join/"+groupInviteToken(groupId) : null,
    hasNext: logRows.length > PAGE_SIZE,
    logs: feed.map(row => row.kind === "settlement" ? row : {...row,
      split:detectSplit(members.map(m=>m.id), splitsByExpense.get(row.id) || [], Math.round(Number(row.amount)*100))})
  }, {headers:{"Cache-Control":"private, no-store"}});
}
