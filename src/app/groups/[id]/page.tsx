import { historicalUsername } from "@/lib/username";
import { notFound, redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2";

import { getPageUser } from "@/lib/currentUser";
import { db } from "@/lib/db";
import { getGroupBalances } from "@/lib/balances";
import { detectSplit } from "@/lib/splits";
import Pagination from "@/components/Pagination";
import ListSearch from "@/components/ListSearch";
import { PAGE_SIZE, listQuery, readPage, readQuery, type PageSearch } from "@/lib/pagination";
import PageShell from "@/components/PageShell";
import Link from "next/link";
import { cookies } from "next/headers";

import { ExpenseIcon, SettleIcon } from "@/components/CategoryIcon";
import { SettingsIcon } from "@/components/icons";
import { formatINR } from "@/lib/format";
import AddExpenseModal from "./AddExpenseModal";
import EditExpenseModal from "./EditExpenseModal";
import EditSettlementModal from "./EditSettlementModal";
import BalancesSection from "./BalancesSection";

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

/** 18/6/2026 */
function formatShortDate(date: Date | string) {
  const d = new Date(date);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

interface SplitRow extends RowDataPacket {
  expense_id: number;
  user_id: number;
  amount_owed: string;
}

export default async function GroupPage({
  params,
  searchParams,
}: {
  searchParams: PageSearch;
  params: Promise<{ id: string }>;
}) {
  const viewer = await getPageUser();

  if (!viewer) {
    redirect("/");
  }

  const { id } = await params;
  const groupId = Number(id);

  if (!Number.isInteger(groupId) || groupId <= 0) {
    notFound();
  }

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
    [groupId, viewer.email],
  );

  const group = groups[0];

  if (!group) {
    notFound();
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

  const page = await readPage(searchParams);
  const query = await readQuery(searchParams);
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
  if (page > 1 && !logRows.length) redirect(`/groups/${groupId}${listQuery(query)}#logs`);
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

  const { debts, simplifiedDebts } = await getGroupBalances(groupId);
  const currentUser = members.find((m) => m.email === viewer.email);
  const payeeIds = new Set(
    [...debts, ...simplifiedDebts]
      .filter((debt) => debt.from.userId === currentUser?.id || debt.to.userId === currentUser?.id)
      .map((debt) => debt.to.userId),
  );
  const payeeUpiIds = Object.fromEntries(
    members.filter((member) => payeeIds.has(member.id)).map((member) => [member.id, member.upi_id]),
  );
  const simplifiedPref =
    (await cookies()).get(`simplify_${groupId}`)?.value === "1";

  const memberList = members.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
  }));

  return (
    <PageShell>

      {/* Group header */}
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            {group.name}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Started by {group.creator_name} on{" "}
            {new Date(group.created_at).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        <Link
          aria-label="Group settings"
          className="mt-8 flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-surface text-xl text-ink/85 transition-colors hover:border-accent/50 hover:text-ink"
          href={`/groups/${group.id}/settings`}
        >
          <SettingsIcon />
        </Link>
      </header>

      {/* Balances */}
      <BalancesSection
        groupId={groupId}
        currentUserId={currentUser?.id ?? null}
        payeeUpiIds={payeeUpiIds}
        debts={debts}
        simplifiedDebts={simplifiedDebts}
        initialSimplified={simplifiedPref}
      />

      {/* Expenses */}
      <section id="logs" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Logs
          </h2>
          <div className="order-last w-full sm:order-none sm:mr-auto sm:max-w-xs sm:flex-1">
            <ListSearch query={query} label="Search expenses by name" />
          </div>
          <div className="ml-auto"><AddExpenseModal groupId={group.id} members={memberList} /></div>
        </div>

        {feed.length > 0 ? (
          <ul className="flex flex-col">
            {feed.map((item) => {
              if (item.kind === "settlement") {
                const settlement = item;
                const youPaid = settlement.payer_id === currentUser?.id;
                const youReceived = settlement.receiver_id === currentUser?.id;

                const payment = `${youPaid ? "You" : settlement.payer_name} paid ${youReceived ? "you" : settlement.receiver_name}`;
                const row = (
                    <>
                      <SettleIcon />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-ink">
                          {payment}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted sm:text-sm">
                          Settlement · {formatShortDate(settlement.created_at)}
                        </span>
                      </span>
                      <span className="tabular-amount text-base font-semibold text-pos sm:text-lg">
                        {formatINR(Number(settlement.amount), 2)}
                      </span>
                    </>
                );
                return (
                  <li key={`${item.kind}-${item.id}`}>
                    {youPaid || youReceived ? (
                      <EditSettlementModal
                        groupId={groupId}
                        settlementId={settlement.id}
                        amount={Number(settlement.amount).toFixed(2)}
                        description={`${payment} on ${formatShortDate(settlement.created_at)}`}
                      >
                        {row}
                      </EditSettlementModal>
                    ) : (
                      <div className="tk-card flex w-full items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">{row}</div>
                    )}
                  </li>
                );
              }

              const expense = item;

              return (
                <li key={`${item.kind}-${item.id}`}>
                  <EditExpenseModal
                    groupId={groupId}
                    expense={{
                      id: expense.id,
                      description: expense.description ?? "",
                      amount: expense.amount,
                      paidByUserId: expense.payer_id,
                      split: detectSplit(
                        members.map((m) => m.id),
                        splitsByExpense.get(expense.id) ?? [],
                        Math.round(Number(expense.amount) * 100),
                      ),
                    }}
                    members={memberList}
                  >
                    <ExpenseIcon />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">
                        {expense.description || "Expense"}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted sm:text-sm">
                        Paid by{" "}
                        {expense.payer_id === currentUser?.id ? "you" : expense.payer_name}{" "}
                        · {formatShortDate(expense.created_at)}
                      </span>
                    </span>
                    <span className="tabular-amount text-base font-semibold text-ink sm:text-lg">
                      {formatINR(Number(expense.amount), 2)}
                    </span>
                  </EditExpenseModal>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/15 bg-surface p-8 text-center">
            <p className="text-sm text-muted">
              {query ? "No expenses match your search." : "No expenses yet. Add the first one above."}
            </p>
          </div>
        )}
        <Pagination page={page} hasNext={logRows.length > PAGE_SIZE} section="logs" query={query} />
      </section>
    </PageShell>
  );
}
