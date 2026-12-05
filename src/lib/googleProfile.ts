import type { RowDataPacket } from "mysql2";
import { db } from "./db";
import { isDuplicateEntry, validUsername } from "./username";

export async function completeGoogleProfile(
  email: string,
  name: string | null | undefined,
  image: string | null | undefined,
  value: unknown,
) {
  async function profileExists() {
    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ? LIMIT 1", [email],
    );
    return rows.length > 0;
  }

  if (await profileExists()) return;
  const username = typeof value === "string" ? value.trim() : "";
  if (!validUsername(username)) return "UsernameRequired";
  try {
    await db.execute(
      "INSERT INTO users (name, username, email, image) VALUES (?, ?, ?, ?)",
      [name || username, username, email, image ?? null],
    );
  } catch (error) {
    if (!isDuplicateEntry(error)) throw error;
    // A concurrent signup for the same email already completed this profile.
    if (!(await profileExists())) return "UsernameTaken";
  }
}
