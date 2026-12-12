import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { User, Wallet, Referral } from "@/models";
import { generateToken, setAuthCookie } from "@/lib/auth";
import { sendEmail, verificationEmailHTML, getEmailVerificationUrl } from "@/lib/email";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
  referralCode: z.string().optional(),
  terms: z.boolean().refine((val) => val === true, "You must accept terms and conditions"),
});

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const validated = registerSchema.parse(body);

    if (validated.password !== validated.confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match" }, { status: 400 });
    }

    const existingUser = await User.findOne({ email: validated.email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json({ error: "Account already exists with this email" }, { status: 409 });
    }

    const referralCode = validated.referralCode?.trim().toUpperCase() || undefined;
    let referrerUser = null;
    if (referralCode) {
      referrerUser = await User.findOne({ referralCode, isActive: true, isSuspended: false });
      if (!referrerUser) {
        return NextResponse.json({ error: "Invalid referral code" }, { status: 400 });
      }
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const user = await User.create({
      name: validated.name,
      email: validated.email.toLowerCase(),
      phone: validated.phone || undefined,
      password: validated.password,
      role: "student",
      referredBy: referralCode,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    if (referrerUser) {
      await Referral.create({
        referrer: referrerUser._id,
        referred: user._id,
        referralCode,
        commissionStatus: "pending",
      });
    }

    await Wallet.create({ user: user._id });

    // Email failures must not block registration (sendEmail never throws)
    await sendEmail({
      to: user.email,
      subject: "Verify your email - AI Explorer",
      html: verificationEmailHTML(user.name, getEmailVerificationUrl(verificationToken)),
    });

    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const res = NextResponse.json(
      {
        success: true,
        message: "Account created successfully. Please verify your email.",
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      },
      { status: 201 }
    );
    setAuthCookie(res, token, "student");
    return res;
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors?.[0]?.message || "Validation error", details: error.errors }, { status: 400 });
    }
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
