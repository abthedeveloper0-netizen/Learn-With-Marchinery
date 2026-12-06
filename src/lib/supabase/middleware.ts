import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_COURSE_SEGMENTS = [
  "/materials",
  "/exams",
  "/chat",
  "/live",
];

function isProtectedCoursePath(pathname: string): boolean {
  if (!pathname.startsWith("/courses/")) return false;
  return PROTECTED_COURSE_SEGMENTS.some((segment) =>
    pathname.includes(segment)
  );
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

  // 1. Protect Owner / Instructor Studio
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

    // Owner / Developer-only routes (Team & Role Management)
    if (
      pathname.startsWith("/studio/team") &&
      role !== "owner" &&
      role !== "developer"
    ) {
      const studioUrl = request.nextUrl.clone();
      studioUrl.pathname = "/studio";
      return NextResponse.redirect(studioUrl);
    }
  }

  // 2. Protect authenticated student course areas
  if (isProtectedCoursePath(pathname) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
