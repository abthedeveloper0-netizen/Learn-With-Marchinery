import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_EXACT_PATHS = ["/", "/courses"];
const PUBLIC_PREFIX_PATHS = [
  "/login",
  "/signup",
  "/auth/callback",
  "/api/auth/",
];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_EXACT_PATHS.includes(pathname)) return true;

  if (
    PUBLIC_PREFIX_PATHS.some(
      (p) => pathname === p || pathname.startsWith(p)
    )
  ) {
    return true;
  }

  // Allow /courses/[slug] overview only (intro, intro video, modules).
  // Deeper routes (/learn, /materials, /exams, /chat, /live) require auth.
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 2 && segments[0] === "courses") {
    return true;
  }

  return false;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Allow local static preview if env vars are not yet configured
  if (!url || !anonKey || url.includes("your-project-id")) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        const isHttps = request.nextUrl.protocol === "https:";
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, {
            ...options,
            secure: isHttps ? options.secure : false,
          })
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // 1. Require an authenticated account for all pages except auth routes
  if (!user && !isPublicPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Redirect signed-in users away from login/signup pages
  if (user && (pathname === "/login" || pathname === "/signup")) {
    const nextParam = request.nextUrl.searchParams.get("next");
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname =
      nextParam && nextParam.startsWith("/") ? nextParam : "/courses";
    targetUrl.search = "";
    return NextResponse.redirect(targetUrl);
  }

  // 2. Protect Owner / Instructor / Developer Studio
  if (pathname.startsWith("/studio")) {
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = profile?.role;
    if (role !== "instructor" && role !== "owner" && role !== "developer") {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = "/courses";
      return NextResponse.redirect(homeUrl);
    }

    // Owner / Developer-only routes (Team & Role Management, Site & Team Editor)
    if (
      (pathname.startsWith("/studio/team") ||
        pathname.startsWith("/studio/site")) &&
      role !== "owner" &&
      role !== "developer"
    ) {
      const studioUrl = request.nextUrl.clone();
      studioUrl.pathname = "/studio";
      return NextResponse.redirect(studioUrl);
    }
  }

  return supabaseResponse;
}
