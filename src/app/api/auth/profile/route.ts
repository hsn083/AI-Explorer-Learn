import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, type UserRole } from "@/lib/auth";
import { getRolesForPortal } from "@/lib/role-routing";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional(),
  profileImage: z.string().trim().max(1000).optional(),
});

export async function PATCH(req: Request) {
  try {
    const portal = new URL(req.url).searchParams.get("portal");
    const roles: UserRole[] | null = portal ? getRolesForPortal(portal) : ["student"];
    if (!roles) return NextResponse.json({ error: "Invalid portal" }, { status: 400 });
    const auth = await requireUser(roles);
    if (auth.error) return auth.error;
    const { name, phone, profileImage } = schema.parse(await req.json());
    auth.user.name = name;
    auth.user.phone = phone || undefined;
    if (profileImage !== undefined) auth.user.profileImage = profileImage || undefined;
    await auth.user.save();
    return NextResponse.json({ success: true, message: "Profile updated" });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors?.[0]?.message || "Validation error" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
