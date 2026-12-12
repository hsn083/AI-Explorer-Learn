import type { ClientSession, Types } from "mongoose";
import { Commission, Wallet, WithdrawalRequest } from "@/models";

const pendingCommissionStatuses = ["pending", "PENDING_APPROVAL"];
const earnedCommissionStatuses = ["approved", "available", "paid", "APPROVED", "PAID", "WITHDRAWAL_REQUESTED"];
const reservedWithdrawalStatuses = ["pending", "processing", "approved", "PENDING_ADMIN_REVIEW", "APPROVED"];
const paidWithdrawalStatuses = ["paid", "PAID"];

export interface WalletFinancialSummary {
  availableBalance: number;
  pendingBalance: number;
  pendingCommission: number;
  reservedWithdrawalBalance: number;
  totalEarnings: number;
  totalWithdrawals: number;
}

export function calculateWalletFinancialSummary(input: {
  pendingCommission: number;
  totalEarnings: number;
  reservedWithdrawalBalance: number;
  totalWithdrawals: number;
}): WalletFinancialSummary {
  return {
    availableBalance: Math.max(0, input.totalEarnings - input.reservedWithdrawalBalance - input.totalWithdrawals),
    pendingBalance: input.pendingCommission,
    pendingCommission: input.pendingCommission,
    reservedWithdrawalBalance: input.reservedWithdrawalBalance,
    totalEarnings: input.totalEarnings,
    totalWithdrawals: input.totalWithdrawals,
  };
}

export async function getWalletFinancials(userId: Types.ObjectId, session?: ClientSession): Promise<WalletFinancialSummary> {
  const commissionAggregate = Commission.aggregate([
    { $match: { affiliate: userId } },
    {
      $group: {
        _id: null,
        pendingCommission: {
          $sum: {
            $cond: [
              { $in: ["$status", pendingCommissionStatuses] },
              { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
              0,
            ],
          },
        },
        totalEarnings: {
          $sum: {
            $cond: [
              { $in: ["$status", earnedCommissionStatuses] },
              { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
              0,
            ],
          },
        },
      },
    },
  ]);
  const withdrawalAggregate = WithdrawalRequest.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: null,
        reservedWithdrawalBalance: {
          $sum: { $cond: [{ $in: ["$status", reservedWithdrawalStatuses] }, "$amount", 0] },
        },
        totalWithdrawals: {
          $sum: { $cond: [{ $in: ["$status", paidWithdrawalStatuses] }, "$amount", 0] },
        },
      },
    },
  ]);
  if (session) {
    commissionAggregate.session(session);
    withdrawalAggregate.session(session);
  }
  const [commissions, withdrawals] = await Promise.all([
    commissionAggregate.exec(),
    withdrawalAggregate.exec(),
  ]);
  const pendingCommission = commissions[0]?.pendingCommission || 0;
  const totalEarnings = commissions[0]?.totalEarnings || 0;
  const reservedWithdrawalBalance = withdrawals[0]?.reservedWithdrawalBalance || 0;
  const totalWithdrawals = withdrawals[0]?.totalWithdrawals || 0;
  return calculateWalletFinancialSummary({
    pendingCommission,
    totalEarnings,
    reservedWithdrawalBalance,
    totalWithdrawals,
  });
}

export async function syncWalletRecord(userId: Types.ObjectId, session?: ClientSession) {
  const financials = await getWalletFinancials(userId, session);
  const wallet = await Wallet.findOneAndUpdate(
    { user: userId },
    { $set: financials, $setOnInsert: { user: userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, ...(session ? { session } : {}) }
  );
  return { wallet, financials };
}

export const WITHDRAWAL_RESERVED_STATUSES = reservedWithdrawalStatuses;
export const WITHDRAWAL_PAID_STATUSES = paidWithdrawalStatuses;
