import { NextResponse, type NextRequest } from "next/server";
import { createUserClient } from "@/server/db/clients";

export async function POST(request: NextRequest) {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  // Only these two destinations: never redirect to an address taken from the request.
  const to = request.nextUrl.searchParams.get("next") === "/admin/connexion" ? "/admin/connexion" : "/connexion";
  return NextResponse.redirect(new URL(to, request.nextUrl.origin), { status: 303 });
}
