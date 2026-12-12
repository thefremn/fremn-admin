import { getApiUser } from "@/lib/api-auth";
import {
  listRequests,
  countRequestsByStatus,
  updateRequestStatus,
  deleteRequest,
} from "@/lib/db/requests";
import { REQUEST_STATUSES } from "@/lib/db/statuses";
import { rangeFromSearchParams } from "@/lib/date-range";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = (searchParams.get("status") || undefined) as
    | (typeof REQUEST_STATUSES)[number]
    | undefined;
  const search = searchParams.get("search") || undefined;
  const page = Number(searchParams.get("page") || "1");

  try {
    const result = await listRequests({ status, search, page, ...rangeFromSearchParams(searchParams) });
    const counts = await countRequestsByStatus();
    return Response.json({
      requests: result.rows,
      total: result.total,
      page: Math.max(1, page),
      pageSize: 50,
      counts,
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load requests" },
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

  const id = Number(body?.id);
  const status = body?.status;

  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  if (typeof status !== "string" || !REQUEST_STATUSES.includes(status as (typeof REQUEST_STATUSES)[number])) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const req = await updateRequestStatus(id, status);
    return Response.json(req);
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
  const id = Number(searchParams.get("id"));

  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    await deleteRequest(id);
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to delete request" },
      { status: 500 },
    );
  }
}
