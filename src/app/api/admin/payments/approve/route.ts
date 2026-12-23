import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  Affiliate,
  Commission,
  Course,
  Enrollment,
  Notification,
  Order,
  Package,
  Payment,
  Referral,
  Settings,
  User,
  type IPayment,
} from "@/models";
import { sendEmail, paymentApprovedEmailHTML, commissionGeneratedEmailHTML } from "@/lib/email";
import { ensureCommissionWalletLedger, syncReferralCommissionEarnings } from "@/lib/commissions";
import { getAffiliateCommissionSplit } from "@/lib/commission-split";
import { splitCommissionAmount } from "@/lib/commission-share";

export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  paymentId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  orderId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  action: z.enum(["approve", "reject"]),
  adminNotes: z.string().trim().max(1000).optional(),
  rejectionReason: z.string().trim().max(1000).optional(),
}).superRefine((value, context) => {
  if (Boolean(value.paymentId) === Boolean(value.orderId)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["paymentId"], message: "Choose exactly one payment or order." });
  }
  if (value.orderId && value.action !== "approve") {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["action"], message: "Orders can only be approved from this workflow." });
  }
  if (value.action === "reject" && !value.rejectionReason?.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["rejectionReason"], message: "A rejection reason is required." });
  }
});

export async function GET(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();

  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "pending";
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const paymentQuery: Record<string, unknown> = {};
  if (status !== "all") {
    const mappedStatus = status === "pending_verification" ? "pending" : status;
    if (!["pending", "approved", "rejected"].includes(mappedStatus)) {
      return NextResponse.json({ error: "Invalid payment status filter." }, { status: 400 });
    }
    paymentQuery.status = mappedStatus;
  }
  if (from || to) {
    const createdAt: Record<string, Date> = {};
    if (from && !Number.isNaN(Date.parse(from))) createdAt.$gte = new Date(from);
    if (to && !Number.isNaN(Date.parse(to))) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      createdAt.$lte = end;
    }
    if (Object.keys(createdAt).length) paymentQuery.createdAt = createdAt;
  }

  const payments = await Payment.find(paymentQuery)
    .sort({ createdAt: -1 })
    .limit(500)
    .populate("user", "name email")
    .populate({
      path: "order",
      select: "orderNumber invoiceNumber itemType package course deletedCourseSnapshot amount status",
      populate: [{ path: "package", select: "name slug" }, { path: "course", select: "title slug" }],
    })
    .lean();
  const filtered = search
    ? payments.filter((payment: any) => {
        const order = payment.order;
        const haystack = [
          payment.user?.name,
          payment.user?.email,
          payment.method,
          payment.transactionId,
          order?.orderNumber,
          order?.invoiceNumber,
          order?.package?.name,
          order?.course?.title,
          order?.deletedCourseSnapshot?.title,
        ].filter(Boolean).join(" ").toLowerCase();
        return haystack.includes(search);
      })
    : payments;

  const response = NextResponse.json({
    success: true,
    payments: filtered.map((payment: any) => {
      const safePayment = { ...payment };
      delete safePayment.proofFileName;
      delete safePayment.proofPublicId;
      delete safePayment.proofUrl;
      delete safePayment.proofMimeType;
      return {
        ...safePayment,
        proofUrl: payment.proofFileName || payment.proofPublicId
          ? `/api/payment-proofs/${payment._id}?portal=admin`
          : undefined,
      };
    }),
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  try {
    await dbConnect();
    const input = reviewSchema.parse(await req.json());
    const admin = auth.user;
    let payment: IPayment | null;
    let order;
    let buyer;
    if (input.orderId) {
      order = await Order.findById(input.orderId);
      if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
      buyer = await User.findById(order.user);
      if (!buyer) return NextResponse.json({ error: "Student record is missing." }, { status: 404 });
      if (!["pending", "pending_verification", "rejected"].includes(order.status)) {
        return NextResponse.json({ error: "This order cannot be approved in its current state." }, { status: 409 });
      }
      if (!order.package && order.deletedCourseSnapshot) {
        return NextResponse.json({ error: "This course was permanently deleted. Its historical payment cannot grant new course access." }, { status: 409 });
      }
      if (!order.package && order.course && !await Course.exists({ _id: order.course, isDeletionPending: { $ne: true } })) {
        return NextResponse.json({ error: "This course is no longer available and cannot grant new access." }, { status: 409 });
      }
      payment = await Payment.findOne({ order: order._id, status: "pending" }).sort({ createdAt: -1 });
      if (!payment) {
        payment = await Payment.create({
          order: order._id,
          user: buyer._id,
          amount: order.amount,
          currency: order.currency,
          method: "WhatsApp",
          status: "pending",
          adminNotes: input.adminNotes || "Confirmed by admin through WhatsApp.",
        });
      }
    } else {
      payment = await Payment.findById(input.paymentId);
      if (!payment) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
      order = await Order.findById(payment.order);
      buyer = await User.findById(payment.user);
      if (!order || !buyer || String(order.user) !== String(payment.user)) {
        return NextResponse.json({ error: "Order or student record is missing." }, { status: 404 });
      }
    }
    if (Number(payment.amount) !== Number(order.amount)) {
      return NextResponse.json({ error: "Payment amount does not match the order amount." }, { status: 409 });
    }
    if (input.action === "reject" && ["approved", "paid"].includes(order.status)) {
      return NextResponse.json({ error: "An approved order cannot be rejected." }, { status: 409 });
    }
    if (input.action === "approve" && !["pending", "pending_verification", "rejected", "approved", "paid"].includes(order.status)) {
      return NextResponse.json({ error: "This order cannot be approved in its current state." }, { status: 409 });
    }

    if (input.action === "reject") {
      if (payment.status !== "pending") {
        return NextResponse.json({ error: `Payment is already ${payment.status}.` }, { status: 409 });
      }
      const reviewedAt = new Date();
      const rejectedPayment = await Payment.findOneAndUpdate(
        { _id: payment._id, status: "pending" },
        {
          $set: {
            status: "rejected",
            reviewedBy: admin._id,
            reviewedAt,
            adminNotes: input.adminNotes,
            rejectionReason: input.rejectionReason,
          },
        },
        { new: true }
      );
      if (!rejectedPayment) {
        return NextResponse.json({ error: "This payment has already been reviewed." }, { status: 409 });
      }
      await Order.updateOne(
        { _id: order._id, status: { $nin: ["approved", "paid"] } },
        {
          $set: {
            status: "rejected",
            rejectionReason: input.rejectionReason,
            adminNotes: input.adminNotes,
            verifiedBy: admin._id,
            verifiedAt: reviewedAt,
          },
        }
      );
      await Notification.create({
        user: buyer._id,
        type: "payment_rejected",
        title: "Payment needs correction",
        message: `Payment for order ${order.orderNumber || order.invoiceNumber} was rejected: ${input.rejectionReason}`,
        actionUrl: `/payments?order=${encodeURIComponent(order.orderNumber || order.invoiceNumber)}`,
        data: { orderId: String(order._id), paymentId: String(payment._id), rejectionReason: input.rejectionReason },
      });
      return NextResponse.json({ success: true, message: "Payment rejected. The student can resubmit proof." });
    }

    if (!order.package && order.deletedCourseSnapshot) {
      return NextResponse.json({ error: "This course was permanently deleted. Its historical payment cannot grant new course access." }, { status: 409 });
    }
    if (!order.package && order.course && !await Course.exists({ _id: order.course, isDeletionPending: { $ne: true } })) {
      return NextResponse.json({ error: "This course is no longer available and cannot grant new access." }, { status: 409 });
    }

    let newlyApproved = false;
    if (payment.status === "pending") {
      const reviewedAt = new Date();
      const adminNotes = input.adminNotes || (input.orderId ? "Confirmed by admin through WhatsApp." : undefined);
      const updatedPayment = await Payment.findOneAndUpdate(
        { _id: payment._id, status: "pending" },
        { $set: { status: "approved", reviewedBy: admin._id, reviewedAt, ...(adminNotes ? { adminNotes } : {}) } },
        { new: true }
      );
      if (!updatedPayment) {
        payment = await Payment.findById(payment._id);
        if (!payment || payment.status !== "approved") {
          return NextResponse.json({ error: "This payment has already been reviewed." }, { status: 409 });
        }
      } else {
        payment = updatedPayment;
        newlyApproved = true;
      }
    } else if (payment.status !== "approved") {
      return NextResponse.json({ error: `Payment is already ${payment.status}.` }, { status: 409 });
    }

    if (!["approved", "paid"].includes(order.status)) {
      if (!["pending", "pending_verification", "rejected"].includes(order.status)) {
        return NextResponse.json({ error: "This order cannot be approved in its current state." }, { status: 409 });
      }
      order.status = "approved";
      order.approvedBy = payment.reviewedBy || admin._id;
      order.approvedAt = payment.reviewedAt || new Date();
      order.verifiedBy = order.approvedBy;
      order.verifiedAt = order.approvedAt;
      if (input.adminNotes || input.orderId) {
        order.adminNotes = input.adminNotes || "Confirmed by admin through WhatsApp.";
      }
      await order.save();
    }

    let courseRecords: Array<{ _id: unknown; totalLessons?: number }> = [];
    let pkg: any = null;
    if (order.package) {
      pkg = await Package.findById(order.package);
      if (pkg) {
        const refs: string[] = pkg.includedCourses || [];
        courseRecords = await Course.find({
          isDeletionPending: { $ne: true },
          $or: [
            { slug: { $in: refs } },
            { _id: { $in: refs.filter((ref) => /^[a-f\d]{24}$/i.test(ref)) } },
          ],
        }).select("_id totalLessons").lean();
      }
    } else if (order.course) {
      const course = await Course.findById(order.course).select("_id totalLessons").lean();
      if (course) courseRecords = [course];
    }

    for (const course of courseRecords) {
      try {
        const result = await Enrollment.updateOne(
          { user: buyer._id, course: course._id },
          {
            $setOnInsert: {
              user: buyer._id,
              course: course._id,
              package: order.package,
              order: order._id,
              status: "active",
              totalLessons: course.totalLessons || 0,
              lessonsCompleted: 0,
              progressPercent: 0,
              enrolledAt: new Date(),
            },
          },
          { upsert: true }
        );
        if (result.upsertedCount) {
          if (order.course) await Course.updateOne({ _id: course._id }, { $inc: { totalEnrollments: 1 } });
        }
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }

    if (newlyApproved && order.package) {
      await Package.updateOne({ _id: order.package }, { $inc: { totalStudents: 1 } });
    }

    const referral = await Referral.findOne({ referred: buyer._id });
    const affiliateProgramSetting = await Settings.findOne({ key: "affiliateSystemEnabled" }).select("value").lean();
    const affiliateProgramEnabled = affiliateProgramSetting?.value !== false;
    const eligible = affiliateProgramEnabled && (order.course ? true : pkg?.affiliateEligible !== false);
    let commission = await Commission.findOne({ order: order._id });
    let createdCommission = false;
    if (!commission && referral && eligible) {
        let rate = pkg?.affiliateCommissionRate;
        if (rate == null && order.course) {
          const courseSetting = await Settings.findOne({ key: "affiliateCourseCommission" });
          if (typeof courseSetting?.value === "number") rate = courseSetting.value;
        }
        if (rate == null && order.package) {
          const packageSetting = await Settings.findOne({ key: "affiliatePackageCommission" });
          if (typeof packageSetting?.value === "number") rate = packageSetting.value;
        }
        if (rate == null) {
          const affiliate = await Affiliate.findOne({ user: referral.referrer, status: "approved" });
          rate = affiliate?.commissionRate;
        }
        if (rate == null) {
          const setting = await Settings.findOne({ key: "affiliateDefaultCommission" });
          rate = typeof setting?.value === "number" ? setting.value : 20;
        }
        const commissionAmount = Math.round((order.amount * rate) / 100);
        const commissionSplit = await getAffiliateCommissionSplit();
        const shares = splitCommissionAmount(commissionAmount, commissionSplit);
        try {
          commission = await Commission.create({
            affiliate: referral.referrer,
            referral: referral._id,
            order: order._id,
            package: order.package,
            course: order.course,
            saleAmount: order.amount,
            commissionRate: rate,
            commissionAmount,
            ...shares,
            affiliateSharePercent: commissionSplit.affiliatePercent,
            platformSharePercent: commissionSplit.platformPercent,
            status: "PENDING_APPROVAL",
          });
          createdCommission = true;
        } catch (error) {
          if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
          commission = await Commission.findOne({ order: order._id });
        }
    }
    if (commission) {
      const commissionReferral = await Referral.findById(commission.referral);
      if (commissionReferral) {
        if (!commissionReferral.firstPurchaseDate) {
          commissionReferral.firstPurchaseDate = new Date();
          commissionReferral.firstPurchaseAmount = order.amount;
        }
        await commissionReferral.save();
        await syncReferralCommissionEarnings(commission.referral);
      }
      await ensureCommissionWalletLedger(commission);
      if (createdCommission) {
        const referrer = await User.findById(commission.affiliate);
        if (referrer) {
          await sendEmail({
            to: referrer.email,
            subject: "You earned a commission - AI Explorer",
            html: commissionGeneratedEmailHTML(
              referrer.name,
              String(commission.affiliateShareAmount ?? commission.commissionAmount),
              order.currency
            ),
          });
        }
      }
    }

    const approvalNotice = await Notification.exists({
      user: buyer._id,
      type: "payment_approved",
      "data.orderId": String(order._id),
    });
    if (!approvalNotice) {
      await Notification.create({
        user: buyer._id,
        type: "payment_approved",
        title: "Purchase approved",
        message: `Payment for order ${order.orderNumber || order.invoiceNumber} is approved and course access is active.`,
        actionUrl: "/student/my-courses",
        data: { orderId: String(order._id), paymentId: String(payment._id) },
      });
    }
    if (newlyApproved) {
      await sendEmail({
        to: buyer.email,
        subject: "Payment approved - AI Explorer",
        html: paymentApprovedEmailHTML(buyer.name, order.orderNumber || order.invoiceNumber),
      });
    }

    return NextResponse.json({
      success: true,
      message: "Payment approved. Entitlements are active.",
      enrolledCourses: courseRecords.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Validation error" }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A payment for this order was created concurrently. Refresh and try again." }, { status: 409 });
    }
    console.error("Review payment error:", error);
    return NextResponse.json({ error: "Could not review this payment." }, { status: 500 });
  }
}
