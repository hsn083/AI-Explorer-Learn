import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Affiliate, Category, Commission, User, Wallet, WithdrawalRequest } from "@/models";

export const dynamic = "force-dynamic";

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
    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    if (error?.code === 11000) return NextResponse.json({ error: "This value already exists." }, { status: 409 });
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
  if (params.resource === "categories") {
    const { Course } = await import("@/models");
    if (await Course.exists({ category: params.id })) return NextResponse.json({ error: "Category is in use by courses." }, { status: 409 });
  }
  const item = await Model.findByIdAndDelete(params.id);
  if (!item) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
