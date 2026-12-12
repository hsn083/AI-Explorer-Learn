import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Order, Payment, PaymentMethod } from "@/models";

const paymentMethodSchemaBase = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
  accountHolder: z.string().trim().max(120).optional(),
  accountNumber: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(120).optional(),
  instructions: z.string().trim().max(1000).optional(),
  qrCode: z.string().url().refine((value) => /^https?:\/\//i.test(value), "QR image must use HTTP or HTTPS.").optional().or(z.literal("")),
  enabled: z.boolean(),
});

const paymentMethodSchema = paymentMethodSchemaBase.superRefine((value, context) => {
  if (value.enabled && (!value.accountHolder || value.accountHolder.length < 2)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["accountHolder"], message: "Account holder is required for enabled methods." });
  }
  if (value.enabled && (!value.accountNumber || value.accountNumber.length < 3)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["accountNumber"], message: "Account number is required for enabled methods." });
  }
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = paymentMethodSchemaBase.partial().superRefine((value, context) => {
      if (value.enabled && (!value.accountHolder || value.accountHolder.length < 2)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["accountHolder"], message: "Account holder is required for enabled methods." });
      }
      if (value.enabled && (!value.accountNumber || value.accountNumber.length < 3)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["accountNumber"], message: "Account number is required for enabled methods." });
      }
    }).parse(await req.json());
    const currentMethod = await PaymentMethod.findById(params.id);
    if (!currentMethod) return NextResponse.json({ error: "Payment method not found." }, { status: 404 });
    if (input.slug && input.slug !== currentMethod.slug) {
      const hasHistory = await Payment.exists({ method: currentMethod.slug }) ||
        await Order.exists({ paymentMethod: currentMethod.slug });
      if (hasHistory) {
        return NextResponse.json({ error: "The reference slug cannot change after this method has purchase history." }, { status: 409 });
      }
    }
    const method = await PaymentMethod.findByIdAndUpdate(params.id, input, { new: true, runValidators: true });
    return NextResponse.json({ success: true, method });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid payment method." }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A payment method with that reference already exists." }, { status: 409 });
    }
    console.error("Update payment method error:", error);
    return NextResponse.json({ error: "Could not update payment method." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const method = await PaymentMethod.findById(params.id);
  if (!method) return NextResponse.json({ error: "Payment method not found." }, { status: 404 });
  const used = await Payment.exists({ method: method.slug });
  const usedByOrder = await Order.exists({ paymentMethod: method.slug });
  if (used || usedByOrder) {
    return NextResponse.json({ error: "This method has purchase history; disable it instead of deleting it." }, { status: 409 });
  }
  await method.deleteOne();
  return NextResponse.json({ success: true });
}
