import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { AuditLog, Commission, WalletTransaction } from "@/models";
import { getWalletFinancials, syncWalletRecord } from "@/lib/wallet-financials";
import { getAffiliateShareAmount } from "@/lib/commission-share";
import { syncReferralCommissionEarnings } from "@/lib/commissions";

export const dynamic = "force-dynamic";

const actionSchema = z.object({
  action: z.enum(["approve", "reject", "reverse", "pay"]),
  reason: z.string().trim().max(1000).optional(),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    const input = actionSchema.parse(await req.json());
    if (["reject", "reverse"].includes(input.action) && !input.reason) {
      return NextResponse.json({ error: "A reason is required." }, { status: 400 });
    }
    await dbConnect();
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const commission = await Commission.findById(params.id).session(session);
        if (!commission) throw new Error("Commission not found.");
        const affiliateShareAmount = getAffiliateShareAmount(commission);
        const previousStatus = commission.status;
        const isPending = ["pending", "PENDING_APPROVAL"].includes(commission.status);
        const isApproved = ["approved", "available", "APPROVED"].includes(commission.status);
        if (input.action === "approve") {
          if (!isPending && !isApproved) throw new Error(`Commission cannot be approved from status ${commission.status}.`);
          if (isPending) {
            commission.status = "APPROVED";
            await commission.save({ session });
          }
          const walletSummary = await getWalletFinancials(commission.affiliate, session);
          await WalletTransaction.findOneAndUpdate(
            { referenceModel: "Commission", referenceId: commission._id, type: "commission_credit" },
            { $set: { status: "completed", description: `Approved commission for order ${commission.order}` },
              $setOnInsert: {
                user: commission.affiliate,
                wallet: (await syncWalletRecord(commission.affiliate, session)).wallet._id,
                amount: affiliateShareAmount,
                balanceBefore: Math.max(0, walletSummary.availableBalance - affiliateShareAmount),
                balanceAfter: walletSummary.availableBalance,
                referenceId: commission._id,
                referenceModel: "Commission",
              },
            },
            { upsert: true, new: true, runValidators: true, session }
          );
          await syncWalletRecord(commission.affiliate, session);
        } else if (input.action === "reject") {
          if (["paid", "PAID", "reversed", "REJECTED", "rejected"].includes(commission.status)) {
            if (!["REJECTED", "rejected"].includes(commission.status)) throw new Error(`Commission cannot be rejected from status ${commission.status}.`);
          } else {
            commission.status = "REJECTED";
            commission.reversalReason = input.reason;
            await commission.save({ session });
          }
          await WalletTransaction.updateMany(
            { referenceModel: "Commission", referenceId: commission._id, type: "commission_credit" },
            { $set: { status: "reversed", description: `Commission rejected: ${input.reason}` } },
            { session }
          );
          await syncWalletRecord(commission.affiliate, session);
          await syncReferralCommissionEarnings(commission.referral, session);
        } else if (input.action === "reverse") {
          if (!isApproved) throw new Error(`Commission cannot be reversed from status ${commission.status}.`);
          commission.status = "reversed";
          commission.reversalReason = input.reason;
          await commission.save({ session });
          await WalletTransaction.updateMany(
            { referenceModel: "Commission", referenceId: commission._id, type: "commission_credit" },
            { $set: { status: "reversed", description: `Commission reversed: ${input.reason}` } },
            { session }
          );
          await syncWalletRecord(commission.affiliate, session);
          await syncReferralCommissionEarnings(commission.referral, session);
        } else {
          throw new Error("Affiliate commissions are not paid through this action. Use withdrawal requests.");
        }

        if (previousStatus !== commission.status) {
          await AuditLog.create([{
            user: auth.user._id,
            action: `commission_${input.action}`,
            entityType: "Commission",
            entityId: String(commission._id),
            oldValues: { status: previousStatus },
            newValues: { status: commission.status, reason: input.reason },
          }], { session });
        }
      });
    } finally {
      await session.endSession();
    }
    const response = NextResponse.json({ success: true });
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid action." }, { status: 400 });
    if (error instanceof Error && (error.message.includes("cannot") || error.message.includes("not paid"))) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message === "Commission not found.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("Commission action error:", error);
    return NextResponse.json({ error: "Could not process commission." }, { status: 500 });
  }
}
