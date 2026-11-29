import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createUserClient } from "@/server/db/clients";

/** Magic-link target. Uses token_hash so it works even if opened in a different browser. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  const nextParam = url.searchParams.get("next") ?? "/dashboard";
  let next = "/dashboard";
  try {
    const parsed = new URL(nextParam, url.origin);
    if (parsed.origin === url.origin) next = parsed.pathname + parsed.search;
  } catch {}

  if (tokenHash) {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/connexion?error=link", url.origin));
}
