import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Order, Payment } from "@/models";
import { SUPPORT_PHONE } from "@/lib/contact-info";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { reference: string } }
) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();

  const order = await Order.findOne({
    user: auth.user._id,
    $or: [{ orderNumber: params.reference }, { invoiceNumber: params.reference }],
  })
    .populate("course", "title slug thumbnail description")
    .populate("package", "name slug image description includedCourses")
    .lean();
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const payments = await Payment.find({ order: order._id }).sort({ createdAt: -1 }).lean();
  const safeOrder = {
    ...order,
    paymentProof: undefined,
    paymentProofPublicId: undefined,
    paymentProofUrl: undefined,
    receiptUrl: undefined,
  };
  return NextResponse.json({
    success: true,
    order: {
      ...safeOrder,
      orderNumber: order.orderNumber || order.invoiceNumber,
      payments: payments.map((payment) => ({
        ...payment,
        proofFileName: undefined,
        proofPublicId: undefined,
        proofUrl: undefined,
        proofMimeType: undefined,
        receiptUrl: undefined,
      })),
    },
    student: { name: auth.user.name, email: auth.user.email },
    whatsappNumber: SUPPORT_PHONE,
  });
}
