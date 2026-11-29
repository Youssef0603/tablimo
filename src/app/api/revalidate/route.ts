import { NextResponse, type NextRequest } from "next/server";
import { invalidateMenu } from "@/server/services/public-menu";

/** Webhook for out-of-band changes (e.g. DB edits by support): POST /api/revalidate { slug } with x-revalidate-secret. */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { slug } = (await request.json().catch(() => ({}))) as { slug?: string };
  if (!slug || !/^[a-z0-9-]{2,48}$/.test(slug)) return NextResponse.json({ error: "slug required" }, { status: 400 });
  invalidateMenu(slug, { slugListChanged: true });
  return NextResponse.json({ revalidated: slug });
}
