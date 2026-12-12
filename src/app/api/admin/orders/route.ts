import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Order, Payment } from "@/models";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "all";
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();
  const query: Record<string, unknown> = {};
  if (status !== "all") {
    if (status === "approved") query.status = { $in: ["approved", "paid"] };
    else query.status = status;
  }
  const createdAt: Record<string, Date> = {};
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (from && !Number.isNaN(Date.parse(from))) createdAt.$gte = new Date(from);
  if (to && !Number.isNaN(Date.parse(to))) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    createdAt.$lte = end;
  }
  if (Object.keys(createdAt).length) query.createdAt = createdAt;

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .limit(500)
    .populate("user", "name email")
    .populate("course", "title slug")
    .populate("package", "name slug")
    .lean();
  const payments = await Payment.find({ order: { $in: orders.map((order) => order._id) } })
    .sort({ createdAt: -1 })
    .lean();
  const paymentsByOrder = new Map<string, typeof payments>();
  for (const payment of payments) {
    const key = String(payment.order);
    paymentsByOrder.set(key, [...(paymentsByOrder.get(key) || []), payment]);
  }
  const withPayments = orders.map((order) => ({
    ...order,
    payments: (paymentsByOrder.get(String(order._id)) || []).map((payment) => ({
      _id: payment._id,
      status: payment.status,
      method: payment.method,
      transactionId: payment.transactionId,
      createdAt: payment.createdAt,
    })),
  }));
  const filtered = search
    ? withPayments.filter((order: any) => [
        order.user?.name, order.user?.email, order.orderNumber, order.invoiceNumber,
        order.course?.title, order.course?.slug, order.package?.name, order.package?.slug,
        order.deletedCourseSnapshot?.title, order.deletedCourseSnapshot?.slug,
        order.deletedCourseSnapshots?.map((snapshot: { title: string }) => snapshot.title).join(" "),
      ].filter(Boolean).join(" ").toLowerCase().includes(search))
    : withPayments;
  return NextResponse.json({ success: true, orders: filtered });
}
