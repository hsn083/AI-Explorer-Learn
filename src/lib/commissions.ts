import type { ClientSession, Types } from "mongoose";
import { getWalletFinancials, syncWalletRecord } from "@/lib/wallet-financials";
import { Commission, Referral, Wallet, WalletTransaction, type ICommission } from "@/models";
import { getAffiliateShareAmount } from "@/lib/commission-share";

export async function ensureCommissionWalletLedger(
  commission: Pick<ICommission, "_id" | "affiliate" | "order" | "commissionAmount" | "affiliateShareAmount" | "status">
) {
  const affiliateShareAmount = getAffiliateShareAmount(commission);
  const wallet = await Wallet.findOneAndUpdate(
    { user: commission.affiliate },
    { $setOnInsert: { user: commission.affiliate } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const financials = await getWalletFinancials(commission.affiliate);
  const status = ["pending", "PENDING_APPROVAL"].includes(commission.status)
    ? "pending"
    : ["rejected", "REJECTED", "reversed"].includes(commission.status)
      ? "reversed"
      : "completed";
  const balanceBefore = status === "completed"
    ? Math.max(0, financials.availableBalance - affiliateShareAmount)
    : financials.availableBalance;

  await WalletTransaction.findOneAndUpdate(
    { referenceModel: "Commission", referenceId: commission._id, type: "commission_credit" },
    {
      $set: {
        amount: affiliateShareAmount,
        balanceBefore,
        balanceAfter: financials.availableBalance,
        status,
        description: `Commission for order ${commission.order}`,
      },
      $setOnInsert: {
        user: commission.affiliate,
        wallet: wallet._id,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );
  await syncWalletRecord(commission.affiliate);
}

export async function syncReferralCommissionEarnings(referralId: Types.ObjectId, session?: ClientSession) {
  const aggregate = Commission.aggregate([
    { $match: { referral: referralId, status: { $nin: ["rejected", "REJECTED", "reversed"] } } },
    {
      $group: {
        _id: null,
        total: { $sum: { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] } },
      },
    },
  ]);
  if (session) aggregate.session(session);
  const [summary] = await aggregate.exec();
  const commissionEarned = summary?.total || 0;
  await Referral.updateOne(
    { _id: referralId },
    { $set: { commissionEarned } },
    session ? { session } : undefined
  );
  return commissionEarned;
}
