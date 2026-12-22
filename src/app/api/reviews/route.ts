import { connection } from "next/server";
import { publicReviews } from "@/lib/server/db";

/** Reviews shown on the home page: only those the owner ticked "Show on website". */
export async function GET() {
  await connection();
  try {
    return Response.json({ reviews: await publicReviews() }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch {
    return Response.json({ reviews: [] });
  }
}
