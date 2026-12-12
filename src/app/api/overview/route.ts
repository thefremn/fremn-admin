import { getApiUser } from "@/lib/api-auth";
import { getOverview } from "@/lib/db/overview";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return Response.json(await getOverview());
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load overview" },
      { status: 500 },
    );
  }
}
