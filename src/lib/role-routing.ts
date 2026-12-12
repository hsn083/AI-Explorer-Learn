import type { UserRole } from "@/models/User";

const USER_ROLES: UserRole[] = ["student", "instructor", "affiliate", "admin", "super_admin"];

export type LoginPortal = "student" | "instructor" | "admin";

export const AUTH_COOKIE_NAMES: Record<UserRole, string> = {
  student: "student_token",
  instructor: "instructor_token",
  affiliate: "affiliate_token",
  admin: "admin_token",
  super_admin: "admin_token",
};

export function getRolesForPortal(portal: string | null): UserRole[] | null {
  switch (portal) {
    case "student": return ["student"];
    case "instructor": return ["instructor"];
    case "affiliate": return ["affiliate"];
    case "admin": return ["admin", "super_admin"];
    default: return null;
  }
}

export function getRolesForPath(pathname: string): UserRole[] {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return ["admin", "super_admin"];
  if (pathname === "/student" || pathname.startsWith("/student/")) return ["student"];
  if (pathname === "/instructor" || pathname.startsWith("/instructor/")) return ["instructor"];
  if (pathname === "/payments" || pathname.startsWith("/payments/")) return ["student"];
  return ["student", "affiliate", "instructor", "admin", "super_admin"];
}

export function getLoginPortal(pathname: string): LoginPortal | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === "/student" || pathname.startsWith("/student/")) return "student";
  if (pathname === "/instructor" || pathname.startsWith("/instructor/")) return "instructor";
  if (pathname === "/payments" || pathname.startsWith("/payments/")) return "student";
  return null;
}

export function isLoginPortal(portal: unknown): portal is LoginPortal {
  return portal === "student" || portal === "instructor" || portal === "admin";
}

export function canAccessLoginPortal(role: UserRole, portal: LoginPortal): boolean {
  if (portal === "admin") return role === "admin" || role === "super_admin";
  return role === portal;
}

export function isUserRole(role: unknown): role is UserRole {
  return typeof role === "string" && USER_ROLES.some((candidate) => candidate === role);
}

export function getRoleHome(role: UserRole): string {
  switch (role) {
    case "student":
      return "/student";
    case "instructor":
      return "/instructor";
    case "affiliate":
      return "/dashboard/affiliate";
    case "admin":
    case "super_admin":
      return "/admin";
  }
}

export function getPostLoginPath(next: string | null, role: UserRole): string {
  if (!next || next.includes("\\") || /[\u0000-\u001f]/.test(next)) return getRoleHome(role);

  let destination: URL;
  try {
    destination = new URL(next, "https://ai-explorer.invalid");
  } catch {
    return getRoleHome(role);
  }

  if (destination.origin !== "https://ai-explorer.invalid" || destination.pathname.startsWith("/api")) {
    return getRoleHome(role);
  }

  const { pathname } = destination;
  if (pathname === "/login" || pathname === "/register") return getRoleHome(role);
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return role === "admin" || role === "super_admin" ? `${pathname}${destination.search}` : getRoleHome(role);
  }
  if (pathname === "/student" || pathname.startsWith("/student/")) {
    return role === "student" ? `${pathname}${destination.search}` : getRoleHome(role);
  }
  if (pathname === "/instructor" || pathname.startsWith("/instructor/")) {
    return role === "instructor" ? `${pathname}${destination.search}` : getRoleHome(role);
  }
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return role === "affiliate" ? `${pathname}${destination.search}` : getRoleHome(role);
  }
  if (pathname === "/payments" || pathname.startsWith("/payments/")) {
    return role === "student" ? `${pathname}${destination.search}` : getRoleHome(role);
  }
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    return role === "student" ? `${pathname}${destination.search}` : getRoleHome(role);
  }

  return `${pathname}${destination.search}`;
}
