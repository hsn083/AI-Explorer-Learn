import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Payment, PaymentMethod, Order } from "@/models";

export const dynamic = "force-dynamic";

const paymentMethodSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
  accountHolder: z.string().trim().max(120).optional().default(""),
  accountNumber: z.string().trim().max(120).optional().default(""),
  bankName: z.string().trim().max(120).optional(),
  instructions: z.string().trim().max(1000).optional(),
  qrCode: z.string().url().refine((value) => /^https?:\/\//i.test(value), "QR image must use HTTP or HTTPS.").optional().or(z.literal("")),
  enabled: z.boolean().default(false),
}).superRefine((value, context) => {
  if (value.enabled && value.accountHolder.length < 2) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["accountHolder"], message: "Account holder is required for enabled methods." });
  }
  if (value.enabled && value.accountNumber.length < 3) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["accountNumber"], message: "Account number is required for enabled methods." });
  }
});

export async function GET() {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const methods = await PaymentMethod.find().sort({ name: 1 }).lean();
  return NextResponse.json({ success: true, methods });
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = paymentMethodSchema.parse(await req.json());
    const method = await PaymentMethod.create(input);
    return NextResponse.json({ success: true, method }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid payment method." }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A payment method with that reference already exists." }, { status: 409 });
    }
    console.error("Create payment method error:", error);
    return NextResponse.json({ error: "Could not save payment method." }, { status: 500 });
  }
}
