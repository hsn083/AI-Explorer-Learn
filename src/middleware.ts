import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import {
  AUTH_COOKIE_NAMES,
  getLoginPortal,
  getRoleHome,
  getRolesForPath,
  isUserRole,
} from "@/lib/role-routing";
import { getJwtSecret } from "@/lib/jwt-secret";
import { SITE_URL } from "@/lib/site-url";

// Pages that need a logged-in user
const protectedPrefixes = ["/dashboard", "/student", "/payments", "/instructor", "/admin"];
const removedAdminSections = new Set([
  "settings",
  "homepage",
  "blog",
  "coupons",
  "notifications",
  "support",
  "manual-payment-verification",
]);

async function getRole(request: NextRequest) {
  const allowedRoles = getRolesForPath(request.nextUrl.pathname);
  const roles: Array<keyof typeof AUTH_COOKIE_NAMES> = [
    "student",
    "instructor",
    "affiliate",
    "admin",
    "super_admin",
  ];
  const candidates = [
    ...roles.filter((role) => allowedRoles.includes(role)),
    ...roles.filter((role) => !allowedRoles.includes(role)),
  ];
  let secret: Uint8Array;
  try {
    secret = new TextEncoder().encode(getJwtSecret());
  } catch (error) {
    console.error("Authentication configuration error:", error);
    return null;
  }
  for (const role of candidates) {
    const token = request.cookies.get(AUTH_COOKIE_NAMES[role])?.value;
    if (!token) continue;
    try {
      const { payload } = await jwtVerify(token, secret);
      if (isUserRole(payload.role)) return payload.role;
    } catch {
      continue;
    }
  }
  return null;
}

function getProtectedLoginUrl(request: NextRequest): URL {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return new URL("/admin/login", request.url);
  }

  const url = new URL("/login", request.url);
  url.searchParams.set("next", `${pathname}${search}`);
  const portal = getLoginPortal(pathname);
  if (portal) url.searchParams.set("portal", portal);
  return url;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (process.env.NODE_ENV === "production") {
    const canonicalUrl = new URL(SITE_URL);
    const apexHost = canonicalUrl.hostname.replace(/^www\./, "");
    const requestedHost = request.nextUrl.hostname.toLowerCase();
    if (
      (requestedHost === apexHost && canonicalUrl.hostname !== apexHost) ||
      (requestedHost === canonicalUrl.hostname && request.nextUrl.protocol !== "https:")
    ) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.hostname = canonicalUrl.hostname;
      redirectUrl.protocol = "https:";
      return NextResponse.redirect(redirectUrl, 308);
    }
  }
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-ai-explorer-pathname", pathname);
  const nextResponse = () => NextResponse.next({
    request: { headers: requestHeaders },
  });
  const adminSection = pathname.startsWith("/admin/") ? pathname.split("/")[2] : undefined;
  if (adminSection && removedAdminSections.has(adminSection)) {
    return new NextResponse("Not Found", { status: 404 });
  }
  if (pathname === "/admin/login") {
    return nextResponse();
  }
  const role = await getRole(request);

  if (protectedPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    if (!role) {
      return NextResponse.redirect(getProtectedLoginUrl(request));
    }

    const allowedRoles = getRolesForPath(pathname);
    if (!allowedRoles.includes(role)) {
      return NextResponse.redirect(getProtectedLoginUrl(request));
    }

    if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
      if (role === "student") {
        const studentPath = pathname.replace(/^\/dashboard/, "/student");
        return NextResponse.redirect(new URL(`${studentPath}${search}`, request.url));
      }
      if (role === "instructor" || role === "admin" || role === "super_admin") {
        return NextResponse.redirect(new URL(getRoleHome(role), request.url));
      }
      if (pathname === "/dashboard") {
        return NextResponse.redirect(new URL(getRoleHome(role), request.url));
      }
      return nextResponse();
    }

  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
