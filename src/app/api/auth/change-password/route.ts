import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, type UserRole } from "@/lib/auth";
import { getRolesForPortal } from "@/lib/role-routing";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const portal = new URL(req.url).searchParams.get("portal");
    const roles: UserRole[] | null = portal ? getRolesForPortal(portal) : ["student"];
    if (!roles) return NextResponse.json({ error: "Invalid portal" }, { status: 400 });
    const auth = await requireUser(roles);
    if (auth.error) return auth.error;
    const { currentPassword, newPassword } = schema.parse(await req.json());
    if (!(await auth.user.comparePassword(currentPassword))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    auth.user.password = newPassword; // hashed by the model's pre-save hook
    await auth.user.save();
    return NextResponse.json({ success: true, message: "Password changed" });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors?.[0]?.message || "Validation error" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
