import { createHash } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const invalidLink = () => Response.json(
    { error: "This link is invalid or has expired. Request a new link to try again." }, { status: 400 },
  );
  if (typeof body?.token !== "string" || !/^[a-f0-9]{64}$/.test(body.token)) return invalidLink();
  if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 255) {
    return Response.json({ error: "Use between 8 and 255 characters for your password." }, { status: 400 });
  }

  const digest = createHash("sha256").update(body.token).digest();
  const validToken = `reset_token_hash = ? AND password_hash IS NOT NULL
    AND reset_requested_at > UTC_TIMESTAMP() - INTERVAL 30 MINUTE`;
  const [rows] = await db.execute<RowDataPacket[]>(`SELECT id FROM users WHERE ${validToken}`, [digest]);
  if (!rows.length) return invalidLink();

  const passwordHash = await hashPassword(body.password);
  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_requested_at = NULL
     WHERE ${validToken}`, [passwordHash, digest],
  );
  if (!result.affectedRows) return invalidLink();
  return Response.json({ ok: true });
}
