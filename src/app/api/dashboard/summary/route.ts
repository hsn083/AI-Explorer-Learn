import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { Enrollment, Certificate, WalletTransaction, Referral, Commission, Order, Payment } from "@/models";
import { getRolesForPortal } from "@/lib/role-routing";
import { getWalletFinancials } from "@/lib/wallet-financials";

export const dynamic = "force-dynamic";

/** Everything the student dashboard pages need in one request. */
export async function GET(req: Request) {
  const portal = new URL(req.url).searchParams.get("portal") || "student";
  const roles = getRolesForPortal(portal);
  if (!roles) return NextResponse.json({ error: "Invalid portal" }, { status: 400 });
  const auth = await requireUser(roles);
  if (auth.error) return auth.error;
  const user = auth.user;

  const [enrollments, certificates, wallet, transactions, referrals, commissions, orders] = await Promise.all([
    Enrollment.find({ user: user._id, status: { $in: ["active", "completed"] } })
      .populate({ path: "course", match: { isDeletionPending: { $ne: true } }, select: "title slug thumbnail level totalLessons category", populate: { path: "category", select: "name" } })
      .lean(),
    Certificate.find({ user: user._id, isRevoked: false }).sort({ completionDate: -1 }).lean(),
    getWalletFinancials(user._id),
    WalletTransaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Referral.find({ referrer: user._id }).sort({ createdAt: -1 }).populate("referred", "name createdAt").lean(),
    Commission.find({ affiliate: user._id }).sort({ createdAt: -1 }).lean(),
    Order.find({ user: user._id }).sort({ createdAt: -1 }).populate("package", "name slug").populate("course", "title slug").lean(),
  ]);
  const activeEnrollments = enrollments.filter((item) => item.course);
  const payments = await Payment.find({ order: { $in: orders.map((order) => order._id) } })
    .sort({ createdAt: -1 })
    .lean();
  const paymentsByOrder = new Map<string, typeof payments>();
  for (const payment of payments) {
    const key = String(payment.order);
    paymentsByOrder.set(key, [...(paymentsByOrder.get(key) || []), payment]);
  }
  const ordersWithPayments = orders.map((order) => ({
    ...order,
    paymentProof: undefined,
    paymentProofPublicId: undefined,
    paymentProofUrl: undefined,
    receiptUrl: undefined,
    payments: (paymentsByOrder.get(String(order._id)) || []).map((payment) => ({
      ...payment,
      proofFileName: undefined,
      proofPublicId: undefined,
      proofUrl: undefined,
      proofMimeType: undefined,
      receiptUrl: undefined,
    })),
  }));

  const response = NextResponse.json({
    success: true,
    referralCode: user.referralCode,
    enrollments: activeEnrollments,
    certificates,
    wallet,
    transactions,
    referrals,
    commissions,
    orders: ordersWithPayments,
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}
