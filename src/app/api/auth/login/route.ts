import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { User } from "@/models";
import { generateToken, setAuthCookie } from "@/lib/auth";
import { canAccessLoginPortal } from "@/lib/role-routing";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  portal: z.enum(["student", "instructor", "admin"]).optional(),
});

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const { email, password, portal } = loginSchema.parse(body);

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        { error: "Your account has been suspended. Please contact support." },
        { status: 403 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Your account is inactive. Please contact support." },
        { status: 403 }
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (portal && !canAccessLoginPortal(user.role, portal)) {
      return NextResponse.json(
        { error: `This account is not authorized for the ${portal} portal.` },
        { status: 403 }
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const res = NextResponse.json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    });
    setAuthCookie(res, token, user.role);
    return res;
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(
        { error: error.errors?.[0]?.message || "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}