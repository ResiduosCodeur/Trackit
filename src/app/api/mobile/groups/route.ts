import { getCurrentUser } from "@/lib/currentUser";
import { getGroupList } from "@/lib/groupSummaries";
import { readPage } from "@/lib/pagination";

export async function GET(request: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return Response.json({ error: "Sign in again" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const page = await readPage(Promise.resolve({page: params.get("page") ?? undefined}));
  const result = await getGroupList(viewer.email, page, params.get("q")?.trim() ?? "");
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

