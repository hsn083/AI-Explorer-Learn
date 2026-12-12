import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Commission, Course, Order, Package, Payment, User, WithdrawalRequest } from "@/models";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const date: Record<string, Date> = {};
  if (from && !Number.isNaN(Date.parse(from))) date.$gte = new Date(from);
  if (to && !Number.isNaN(Date.parse(to))) {
    const end = new Date(to); end.setHours(23, 59, 59, 999); date.$lte = end;
  }
  const orderQuery = Object.keys(date).length ? { createdAt: date } : {};

  const [
    totalStudents, activeStudents, totalInstructors, totalCourses, publishedCourses,
    totalPackages, totalOrders, pendingPayments, approvedOrders, rejectedOrders,
    pendingCommissions, paidCommissions, withdrawalTotal, commissionShares, paidPlatformCommission,
  ] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "student", isActive: true, isSuspended: false }),
    User.countDocuments({ role: "instructor" }),
    Course.countDocuments(),
    Course.countDocuments({ isPublished: true }),
    Package.countDocuments(),
    Order.countDocuments(orderQuery),
    Payment.countDocuments({ status: "pending" }),
    Order.countDocuments({ ...orderQuery, status: { $in: ["approved", "paid"] } }),
    Order.countDocuments({ ...orderQuery, status: "rejected" }),
    Commission.countDocuments({ status: { $in: ["pending", "PENDING_APPROVAL", "approved", "APPROVED"] } }),
    Commission.aggregate([
      { $match: { status: { $in: ["paid", "PAID"] } } },
      { $group: { _id: null, total: { $sum: { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] } } } },
    ]),
    WithdrawalRequest.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Commission.aggregate([
      { $match: { status: { $nin: ["rejected", "REJECTED", "reversed"] } } },
      {
        $group: {
          _id: null,
          platformShare: { $sum: { $ifNull: ["$platformShareAmount", 0] } },
          pendingAffiliateShare: {
            $sum: {
              $cond: [
                { $in: ["$status", ["pending", "PENDING_APPROVAL"]] },
                { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
                0,
              ],
            },
          },
          pendingPlatformShare: {
            $sum: {
              $cond: [
                { $in: ["$status", ["pending", "PENDING_APPROVAL"]] },
                { $ifNull: ["$platformShareAmount", 0] },
                0,
              ],
            },
          },
          approvedAffiliateShare: {
            $sum: {
              $cond: [
                { $in: ["$status", ["approved", "available", "APPROVED", "paid", "PAID", "WITHDRAWAL_REQUESTED"]] },
                { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
                0,
              ],
            },
          },
          approvedPlatformShare: {
            $sum: {
              $cond: [
                { $in: ["$status", ["approved", "available", "APPROVED", "paid", "PAID", "WITHDRAWAL_REQUESTED"]] },
                { $ifNull: ["$platformShareAmount", 0] },
                0,
              ],
            },
          },
        },
      },
    ]),
    Commission.aggregate([
      { $match: { status: { $in: ["paid", "PAID"] } } },
      { $group: { _id: null, total: { $sum: { $ifNull: ["$platformShareAmount", 0] } } } },
    ]),
  ]);

  const [approvedRevenue, monthlyRevenue, courseSales, packageSales] = await Promise.all([
    Order.aggregate([{ $match: { ...orderQuery, status: { $in: ["approved", "paid"] } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Order.aggregate([
      { $match: { ...orderQuery, status: { $in: ["approved", "paid"] } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, revenue: { $sum: "$amount" }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { ...orderQuery, status: { $in: ["approved", "paid"] }, itemType: "COURSE", course: { $exists: true } } },
      { $group: { _id: "$course", orders: { $sum: 1 }, revenue: { $sum: "$amount" } } },
    ]),
    Order.aggregate([
      { $match: { ...orderQuery, status: { $in: ["approved", "paid"] }, itemType: "PACKAGE", package: { $exists: true } } },
      { $group: { _id: "$package", orders: { $sum: 1 }, revenue: { $sum: "$amount" } } },
    ]),
  ]);

  const report = {
    totalStudents, activeStudents, totalInstructors, totalCourses, publishedCourses,
    totalPackages, totalOrders, pendingPayments, approvedOrders, rejectedOrders,
    approvedRevenue: approvedRevenue[0]?.total || 0,
    pendingCommissionRecords: pendingCommissions,
    paidCommission: paidCommissions[0]?.total || 0,
    pendingAffiliateCommissionShare: commissionShares[0]?.pendingAffiliateShare || 0,
    approvedAffiliateCommissionShare: commissionShares[0]?.approvedAffiliateShare || 0,
    platformCommissionShare: commissionShares[0]?.platformShare || 0,
    pendingPlatformCommissionShare: commissionShares[0]?.pendingPlatformShare || 0,
    approvedPlatformCommissionShare: commissionShares[0]?.approvedPlatformShare || 0,
    paidPlatformCommissionShare: paidPlatformCommission[0]?.total || 0,
    withdrawalTotal: withdrawalTotal[0]?.total || 0,
    monthlyRevenue,
    courseSales,
    packageSales,
  };
  if (searchParams.get("format") === "csv") {
    const csv = "metric,value\n" + Object.entries(report).filter(([, value]) => typeof value === "number").map(([key, value]) => `${key},${value}`).join("\n");
    return new NextResponse(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=ai-explorer-reports.csv" } });
  }
  return NextResponse.json({ success: true, report });
}
