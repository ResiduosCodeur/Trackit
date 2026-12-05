import { getCurrentUser } from "@/lib/currentUser";
import { db } from "@/lib/db";

export async function PATCH(request: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return Response.json({ error: "Sign in again" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const id = typeof body?.upi_id === "string" ? body.upi_id.trim() : null;
  if (id === null || id.length > 255 || (id && !/^[a-z0-9][a-z0-9._-]*@[a-z][a-z0-9]*$/i.test(id))) {
    return Response.json({ error: "Enter a UPI ID such as name@bank." }, { status: 400 });
  }
  await db.execute("UPDATE users SET upi_id = ? WHERE id = ?", [id || null, viewer.id]);
  return Response.json({ upi_id: id || null });
}
