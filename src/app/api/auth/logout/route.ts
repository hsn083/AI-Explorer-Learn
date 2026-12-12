import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth";
import { getRolesForPortal } from "@/lib/role-routing";

export async function POST(req: Request) {
  try {
    const res = NextResponse.json({
      success: true,
      message: "Logged out successfully",
    });
    const portal = new URL(req.url).searchParams.get("portal");
    const roles = portal ? getRolesForPortal(portal) : null;
    if (portal && !roles) return NextResponse.json({ error: "Invalid portal" }, { status: 400 });
    clearAuthCookie(res, roles?.[0]);
    return res;
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}