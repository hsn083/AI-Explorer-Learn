import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PaymentMethod, Settings } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const [methods, whatsappSetting, primarySetting, salesSetting] = await Promise.all([
    PaymentMethod.find({ enabled: true })
      .select("name slug accountHolder accountNumber bankName instructions qrCode")
      .sort({ name: 1 })
      .lean(),
    Settings.findOne({ key: "whatsappBusinessNumber", isPublic: true }).select("value").lean(),
    Settings.findOne({ key: "primaryWhatsappNumber", isPublic: true }).select("value").lean(),
    Settings.findOne({ key: "salesWhatsappNumber", isPublic: true }).select("value").lean(),
  ]);
  const whatsappNumber =
    typeof whatsappSetting?.value === "string" && whatsappSetting.value
      ? whatsappSetting.value
      : typeof primarySetting?.value === "string" && primarySetting.value
        ? primarySetting.value
        : typeof salesSetting?.value === "string" ? salesSetting.value : "";
  return NextResponse.json({
    success: true,
    methods,
    whatsappNumber,
  });
}
