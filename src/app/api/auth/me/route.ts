import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import type { UserRole } from "@/lib/auth";
import { getRolesForPortal } from "@/lib/role-routing";

export const dynamic = "force-dynamic";
const NO_STORE = "private, no-store, no-cache, max-age=0, must-revalidate";

function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", NO_STORE);
  return response;
}

export async function GET(req: Request) {
  try {
    const portal = new URL(req.url).searchParams.get("portal");
    const roles: UserRole[] | null = portal ? getRolesForPortal(portal) : ["student"];
    if (!roles) return noStore(NextResponse.json({ error: "Invalid portal" }, { status: 400 }));
    const auth = await requireUser(roles);
    if (auth.error) return noStore(auth.error);
    const { user } = auth;

    return noStore(NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        referralCode: user.referralCode,
        profileImage: user.profileImage,
        isActive: user.isActive,
        isSuspended: user.isSuspended,
      },
    }));
  } catch (error) {
    console.error("Auth me error:", error);
    return noStore(NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    ));
  }
}