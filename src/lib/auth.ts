import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { User } from "@/models/User";
import { AUTH_COOKIE_NAMES } from "@/lib/role-routing";
import { getJwtSecret } from "@/lib/jwt-secret";

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
const ALL_ROLES: UserRole[] = ["student", "instructor", "affiliate", "admin", "super_admin"];

export type UserRole = "student" | "instructor" | "affiliate" | "admin" | "super_admin";

export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);
}

export function verifyToken(token: string): JWTPayload | null {
  let secret: string;
  try {
    secret = getJwtSecret();
  } catch (error) {
    console.error("Authentication configuration error:", error);
    return null;
  }
  try {
    return jwt.verify(token, secret) as JWTPayload;
  } catch {
    return null;
  }
}

function getTokensFromCookies(allowedRoles: UserRole[] = ALL_ROLES): string[] {
  const cookieStore = cookies();
  const cookieNames = Array.from(new Set(allowedRoles.map((role) => AUTH_COOKIE_NAMES[role])));
  return cookieNames
    .map((cookieName) => cookieStore.get(cookieName)?.value)
    .filter((token): token is string => Boolean(token));
}

export function getTokenFromCookies(allowedRoles: UserRole[] = ALL_ROLES): string | null {
  return getTokensFromCookies(allowedRoles)[0] || null;
}

export function setAuthCookie(response: NextResponse, token: string, role: UserRole) {
  response.cookies.set("token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(AUTH_COOKIE_NAMES[role], token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookie(response: NextResponse, role?: UserRole) {
  const cookieNames = role
    ? [AUTH_COOKIE_NAMES[role]]
    : Array.from(new Set([...Object.values(AUTH_COOKIE_NAMES), "token"]));
  for (const cookieName of cookieNames) {
    response.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
}

export function hasRole(userRole: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}

/**
 * Returns the logged-in user (fresh from the DB) or null.
 * Use inside Route Handlers / Server Components.
 */
export async function getCurrentUser(allowedRoles: UserRole[] = ALL_ROLES) {
  const tokens = getTokensFromCookies(allowedRoles);
  let databaseConnected = false;
  for (const token of tokens) {
    const payload = verifyToken(token);
    if (!payload || !hasRole(payload.role, allowedRoles)) continue;
    if (!databaseConnected) {
      await dbConnect();
      databaseConnected = true;
    }
    const user = await User.findById(payload.userId);
    if (
      user &&
      user.isActive &&
      !user.isSuspended &&
      !user.isDeleted &&
      user.role === payload.role &&
      hasRole(user.role, allowedRoles)
    ) return user;
  }
  return null;
}

/**
 * Guard for API routes. Returns { user } on success or { error: NextResponse }.
 */
export async function requireUser(allowedRoles?: UserRole[]) {
  const user = await getCurrentUser(allowedRoles);
  if (!user) {
    return { error: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }
  if (allowedRoles && !hasRole(user.role, allowedRoles)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user };
}
