export const usernameHint = "Use 1–50 letters, numbers, periods, underscores, or hyphens.";

export function validUsername(value: string) {
  return /^[a-zA-Z0-9._-]{1,50}$/.test(value);
}

export function isDuplicateEntry(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY";
}

// Older deleted accounts kept their original username in the ledger.
export function historicalUsername(table: "users" | "payer" | "receiver" | "debtor") {
  return `CASE WHEN ${table}.email = CONCAT('deleted-', ${table}.id, '@deleted.invalid')
    THEN 'Deleted user' ELSE ${table}.username END`;
}
