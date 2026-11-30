import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie for authenticated areas only.
 * Public menu pages are NOT matched, so they stay fully cacheable at the edge.
 */
export async function middleware(request: NextRequest) {
  // ?lang=fr|ar on owner pages: remember the UI language (cookie), visible to this very request too.
  const lang = request.nextUrl.searchParams.get("lang");
  const setLang = lang === "fr" || lang === "en" || lang === "ar" ? lang : null;
  if (setLang) request.cookies.set("tablimo_lang", setLang);
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data } = await supabase.auth.getUser();
  if (setLang) response.cookies.set("tablimo_lang", setLang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  const path = request.nextUrl.pathname;
  const isAdminLogin = path === "/admin/connexion";
  const needsAuth = path.startsWith("/dashboard") || (path.startsWith("/admin") && !isAdminLogin);
  if (needsAuth && !data.user) {
    const url = request.nextUrl.clone();
    // The admin has a private sign-in page; owners use /connexion.
    const toAdmin = path.startsWith("/admin");
    url.pathname = toAdmin ? "/admin/connexion" : "/connexion";
    url.search = toAdmin ? "" : `?next=${encodeURIComponent(path)}`;
    const redirect = NextResponse.redirect(url);
    if (setLang) redirect.cookies.set("tablimo_lang", setLang, { path: "/", maxAge: 31536000, sameSite: "lax" });
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/connexion", "/auth/:path*"],
};
