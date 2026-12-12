import { getApiUser } from "@/lib/api-auth";
import {
  listDemos,
  countDemosByStatus,
  updateDemoStatus,
  deleteDemo,
} from "@/lib/db/demos";
import { DEMO_STATUSES } from "@/lib/db/statuses";
import { rangeFromSearchParams } from "@/lib/date-range";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = (searchParams.get("status") || undefined) as
    | (typeof DEMO_STATUSES)[number]
    | undefined;
  const search = searchParams.get("search") || undefined;
  const page = Number(searchParams.get("page") || "1");

  try {
    const result = await listDemos({ status, search, page, ...rangeFromSearchParams(searchParams) });
    const counts = await countDemosByStatus();
    return Response.json({
      demos: result.rows,
      total: result.total,
      page: Math.max(1, page),
      pageSize: 50,
      counts,
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load demos" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: unknown;
    status?: unknown;
  } | null;

  const id = String(body?.id ?? "");
  const status = body?.status;

  if (!id) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  if (!DEMO_STATUSES.includes(status as (typeof DEMO_STATUSES)[number])) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const demo = await updateDemoStatus(id, status);
    return Response.json(demo);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to update status" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";

  if (!id) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    await deleteDemo(id);
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to delete demo" },
      { status: 500 },
    );
  }
}
