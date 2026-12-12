import { getApiUser } from "@/lib/api-auth";
import { getDashboardStats } from "@/lib/db/stats";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const stats = await getDashboardStats();
    return Response.json(stats);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load stats" },
      { status: 500 },
    );
  }
}
