import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PaymentMethod } from "@/models";
import { SUPPORT_PHONE } from "@/lib/contact-info";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const methods = await PaymentMethod.find({ enabled: true })
    .select("name slug accountHolder accountNumber bankName instructions qrCode")
    .sort({ name: 1 })
    .lean();
  return NextResponse.json({
    success: true,
    methods,
    whatsappNumber: SUPPORT_PHONE,
  });
}
