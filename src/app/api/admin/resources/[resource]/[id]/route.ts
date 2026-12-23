import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Affiliate, Category, Commission, User, Wallet, WithdrawalRequest } from "@/models";

export const dynamic = "force-dynamic";

const studentUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(6).max(128).optional(),
  isSuspended: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one student field to update.");

const safeUserSelect = "-password -emailVerificationToken -emailVerificationExpires -passwordResetToken -passwordResetExpires";

const models: Record<string, any> = {
  categories: Category, affiliates: Affiliate, commissions: Commission,
  wallets: Wallet, withdrawals: WithdrawalRequest,
  students: User, instructors: User,
};

export async function PATCH(req: Request, { params }: { params: { resource: string; id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  const Model = models[params.resource];
  if (!Model) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  try {
    await dbConnect();
    const body = await req.json();
    if (params.resource === "students") {
      const input = studentUpdateSchema.parse(body);
      const student = await User.findOne({ _id: params.id, role: "student", isDeleted: { $ne: true } });
      if (!student) return NextResponse.json({ error: "Student not found." }, { status: 404 });
      if (input.name !== undefined) student.name = input.name;
      if (input.email !== undefined) student.email = input.email;
      if (input.phone !== undefined) student.phone = input.phone || undefined;
      if (input.password !== undefined) student.password = input.password;
      if (input.isSuspended !== undefined) student.isSuspended = input.isSuspended;
      await student.save();
      const safeItem = await User.findById(student._id).select(safeUserSelect).lean();
      return NextResponse.json({ success: true, item: safeItem });
    }
    delete body.password;
    delete body.walletBalance;
    delete body.commissionAmount;
    if (params.resource === "instructors") {
      body.role = "instructor";
      delete body.password;
      if (typeof body.expertise === "string") body.expertise = body.expertise.split(",").map((value: string) => value.trim()).filter(Boolean);
      if (typeof body.certificates === "string") body.certificates = body.certificates.split("\n").map((value: string) => value.trim()).filter(Boolean);
      if (typeof body.qualifications === "string") body.qualifications = body.qualifications.split("\n").map((value: string) => value.trim()).filter(Boolean);
      if (Array.isArray(body.certificateImages)) body.certificateImages = body.certificateImages.filter((value: unknown) => typeof value === "string" && /^https?:\/\//i.test(value.trim())).map((value: string) => value.trim());
    }
    const item = await Model.findByIdAndUpdate(params.id, { $set: body }, { new: true, runValidators: true });
    if (!item) return NextResponse.json({ error: "Record not found." }, { status: 404 });
    if (params.resource === "instructors") {
      const safeItem = await User.findById(item._id).select(safeUserSelect).lean();
      return NextResponse.json({ success: true, item: safeItem });
    }
    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    if (error?.code === 11000) return NextResponse.json({ error: "This value already exists." }, { status: 409 });
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid student details." }, { status: 400 });
    console.error(`Update ${params.resource} error:`, error);
    return NextResponse.json({ error: "Could not update record." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { resource: string; id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  const Model = models[params.resource];
  if (!Model) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  await dbConnect();
  if (params.resource === "students") {
    const student = await User.findOne({ _id: params.id, role: "student", isDeleted: { $ne: true } });
    if (!student) return NextResponse.json({ error: "Student not found." }, { status: 404 });
    student.name = "Deleted Student";
    student.email = `deleted-${String(student._id)}@deleted.invalid`;
    student.phone = undefined;
    student.password = randomBytes(32).toString("hex");
    student.isActive = false;
    student.isSuspended = true;
    student.isDeleted = true;
    student.isEmailVerified = false;
    student.emailVerificationToken = undefined;
    student.emailVerificationExpires = undefined;
    student.passwordResetToken = undefined;
    student.passwordResetExpires = undefined;
    student.profileImage = undefined;
    student.biography = undefined;
    student.expertise = [];
    student.certificates = [];
    student.certificateImages = [];
    student.qualifications = [];
    student.lastLoginAt = undefined;
    await student.save();
    return NextResponse.json({ success: true });
  }
  if (params.resource === "categories") {
    const { Course } = await import("@/models");
    if (await Course.exists({ category: params.id })) return NextResponse.json({ error: "Category is in use by courses." }, { status: 409 });
  }
  const item = await Model.findByIdAndDelete(params.id);
  if (!item) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
