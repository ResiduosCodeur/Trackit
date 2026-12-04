import { createHash, randomBytes } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { after } from "next/server";
import { createTransport } from "nodemailer";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const from = process.env.PASSWORD_RESET_FROM;
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !pass || !from || !baseUrl) {
    const missing = Object.entries({
      SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass,
      PASSWORD_RESET_FROM: from, NEXTAUTH_URL: baseUrl,
    }).filter(([, value]) => !value).map(([name]) => name);
    console.error("Password recovery configuration is invalid", { missing, invalidPort: !Number.isInteger(port) || port < 1 || port > 65535 });
    return Response.json({ error: "Password recovery is temporarily unavailable." }, { status: 503 });
  }

  const link = new URL("/reset-password", baseUrl);
  const token = randomBytes(32).toString("hex");
  link.hash = token;
  const digest = createHash("sha256").update(token).digest();
  // Claim the send slot atomically, including when two requests arrive together.
  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE users SET reset_token_hash = ?, reset_requested_at = UTC_TIMESTAMP()
     WHERE email = ? AND password_hash IS NOT NULL
       AND (reset_requested_at IS NULL OR reset_requested_at <= UTC_TIMESTAMP() - INTERVAL 2 MINUTE)`,
    [digest, email],
  );

  if (result.affectedRows) {
    console.info("Password recovery scheduled SMTP delivery.");
    after(async () => {
      try {
        const [rows] = await db.execute<(RowDataPacket & { email: string })[]>(
          "SELECT email FROM users WHERE reset_token_hash = ? AND password_hash IS NOT NULL", [digest],
        );
        if (!rows.length) {
          console.info("Password recovery skipped a superseded request.");
          return;
        }
        const mailer = createTransport({
          host, port, secure: port === 465, requireTLS: port !== 465,
          auth: { user, pass },
          connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000,
        });
        await mailer.sendMail({
          from,
          to: { name: "", address: rows[0].email },
          subject: "Reset your Trackit password",
          text: `Use this link within 30 minutes to choose a new Trackit password:\n\n${link.href}\n\nIf you didn't request this, you can ignore this email.`,
        });
        console.info("Password recovery email accepted by SMTP.");
      } catch (error) {
        // SMTP messages can contain addresses. Only log diagnostic codes.
        console.error("Password recovery delivery failed", {
          code: error instanceof Error && "code" in error ? error.code : undefined,
          responseCode: error instanceof Error && "responseCode" in error ? error.responseCode : undefined,
        });
        await db.execute("UPDATE users SET reset_token_hash = NULL WHERE reset_token_hash = ?", [digest]);
      }
    });
  } else {
    console.info("Password recovery skipped delivery (no eligible account or within cooldown).");
  }
  return Response.json({ ok: true });
}
