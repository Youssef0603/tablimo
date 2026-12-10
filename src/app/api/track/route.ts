import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAnonClient } from "@/server/db/clients";

const body = z.object({
  r: z.uuid(),
  m: z.enum(["menu_view", "dish_view", "whatsapp_tap", "share", "call_tap", "maps_tap"]),
  d: z.uuid().optional(),
  t: z.string().regex(/^[A-Za-z0-9_-]{1,24}$/).optional(),
  b: z.string().regex(/^[a-z0-9-]{1,48}$/).optional(),
});

/** Analytics beacon (navigator.sendBeacon). Increments an aggregated daily counter. */
export async function POST(request: NextRequest) {
  let parsed;
  try {
    parsed = body.safeParse(JSON.parse(await request.text()));
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const { r, m, d, t, b } = parsed.data;
  // Ignore obvious bots to keep counters meaningful.
  const ua = request.headers.get("user-agent") ?? "";
  if (/bot|crawl|spider|preview|facebookexternalhit|WhatsApp/i.test(ua)) return new NextResponse(null, { status: 204 });
  await createAnonClient().rpc("track_event", { p_restaurant: r, p_metric: m, p_dish: d, p_table: t, p_branch: b });
  return new NextResponse(null, { status: 204 });
}
