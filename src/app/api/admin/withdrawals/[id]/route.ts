import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { AuditLog, Wallet, WalletTransaction, WithdrawalRequest } from "@/models";
import { getWalletFinancials, syncWalletRecord } from "@/lib/wallet-financials";

export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["approve", "reject", "pay"]),
  reason: z.string().trim().max(1000).optional(),
  transactionReference: z.string().trim().max(200).optional(),
});

const pendingStatuses = ["pending", "processing", "PENDING_ADMIN_REVIEW"];
const approvedStatuses = ["approved", "APPROVED"];
const paidStatuses = ["paid", "PAID"];
const rejectedStatuses = ["rejected", "REJECTED"];

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Could not process withdrawal.";
  if (message === "Withdrawal not found.") return NextResponse.json({ error: message }, { status: 404 });
  if (message.startsWith("A rejection reason") || message.startsWith("A payment transaction")) {
    return NextResponse.json({ error: message }, { status: 400 });
  }
  if (message.includes("cannot") || message.includes("must be") || message.includes("already")) {
    return NextResponse.json({ error: message }, { status: 409 });
  }
  console.error("Withdrawal action error:", error);
  return NextResponse.json({ error: "Could not process withdrawal." }, { status: 500 });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  let input: z.infer<typeof schema>;
  try {
    input = schema.parse(await req.json());
    if (input.action === "reject" && !input.reason) throw new Error("A rejection reason is required.");
    if (input.action === "pay" && !input.transactionReference) throw new Error("A payment transaction reference is required.");
    await dbConnect();
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const withdrawal = await WithdrawalRequest.findById(params.id).session(session);
        if (!withdrawal) throw new Error("Withdrawal not found.");
        const wallet = await Wallet.findById(withdrawal.wallet).session(session);
        if (!wallet) throw new Error("Wallet not found.");

        const originalStatus = withdrawal.status;
        if (input.action === "approve") {
          if (approvedStatuses.includes(withdrawal.status)) return;
          if (!pendingStatuses.includes(withdrawal.status)) {
            throw new Error(`Withdrawal cannot be approved from status ${withdrawal.status}.`);
          }
          withdrawal.status = "APPROVED";
          withdrawal.processedBy = auth.user._id;
          withdrawal.processedAt = new Date();
          await withdrawal.save({ session });
        } else if (input.action === "reject") {
          if (rejectedStatuses.includes(withdrawal.status)) {
            await syncRejectedWithdrawal(withdrawal, wallet, session);
            return;
          }
          if (paidStatuses.includes(withdrawal.status)) throw new Error("A paid withdrawal cannot be rejected.");
          if (![...pendingStatuses, ...approvedStatuses].includes(withdrawal.status)) {
            throw new Error(`Withdrawal cannot be rejected from status ${withdrawal.status}.`);
          }
          const before = await getWalletFinancials(withdrawal.user, session);
          withdrawal.status = "REJECTED";
          withdrawal.adminNotes = input.reason;
          withdrawal.processedBy = auth.user._id;
          withdrawal.processedAt = new Date();
          await withdrawal.save({ session });
          await syncRejectedWithdrawal(withdrawal, wallet, session, before);
        } else {
          if (!paidStatuses.includes(withdrawal.status)) {
            if (!approvedStatuses.includes(withdrawal.status)) {
              throw new Error("Withdrawal must be approved before it can be marked paid.");
            }
            withdrawal.status = "PAID";
            withdrawal.transactionReference = input.transactionReference;
            withdrawal.processedBy = auth.user._id;
            withdrawal.processedAt = new Date();
            await withdrawal.save({ session });
          }
          const after = await getWalletFinancials(withdrawal.user, session);
          await WalletTransaction.findOneAndUpdate(
            { referenceModel: "WithdrawalRequest", referenceId: withdrawal._id, type: "withdrawal_paid" },
            {
              $set: {
                amount: withdrawal.amount,
                balanceBefore: after.availableBalance,
                balanceAfter: after.availableBalance,
                status: "completed",
                description: `Withdrawal paid; reference ${withdrawal.transactionReference || input.transactionReference}`,
              },
              $setOnInsert: {
                user: withdrawal.user,
                wallet: wallet._id,
              },
            },
            { upsert: true, new: true, runValidators: true, session }
          );
          await WalletTransaction.updateMany(
            {
              referenceModel: "WithdrawalRequest",
              referenceId: withdrawal._id,
              type: { $in: ["withdrawal", "withdrawal_reserved"] },
            },
            { $set: { status: "completed", description: `Reserved amount paid for withdrawal ${withdrawal._id}` } },
            { session }
          );
          await syncWalletRecord(withdrawal.user, session);
        }

        if (originalStatus !== withdrawal.status) {
          await AuditLog.create([{
            user: auth.user._id,
            action: `withdrawal_${input.action}`,
            entityType: "WithdrawalRequest",
            entityId: String(withdrawal._id),
            oldValues: { status: originalStatus },
            newValues: { status: withdrawal.status, amount: withdrawal.amount, reason: input.reason, transactionReference: input.transactionReference },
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
    return errorResponse(error);
  }
}

async function syncRejectedWithdrawal(
  withdrawal: InstanceType<typeof WithdrawalRequest>,
  wallet: InstanceType<typeof Wallet>,
  session: mongoose.ClientSession,
  before?: Awaited<ReturnType<typeof getWalletFinancials>>
) {
  const prior = before || await getWalletFinancials(withdrawal.user, session);
  await WalletTransaction.updateMany(
    {
      referenceModel: "WithdrawalRequest",
      referenceId: withdrawal._id,
      type: { $in: ["withdrawal", "withdrawal_reserved"] },
    },
    { $set: { status: "reversed", description: `Withdrawal reservation released for request ${withdrawal._id}` } },
    { session }
  );
  const financials = await getWalletFinancials(withdrawal.user, session);
  await WalletTransaction.findOneAndUpdate(
    { referenceModel: "WithdrawalRequest", referenceId: withdrawal._id, type: "withdrawal_refunded" },
    {
      $set: {
        amount: withdrawal.amount,
        balanceBefore: prior.availableBalance,
        balanceAfter: financials.availableBalance,
        status: "completed",
        description: `Reserved funds returned after withdrawal rejection: ${withdrawal.adminNotes || ""}`.trim(),
      },
      $setOnInsert: {
        user: withdrawal.user,
        wallet: wallet._id,
      },
    },
    { upsert: true, new: true, runValidators: true, session }
  );
  await syncWalletRecord(withdrawal.user, session);
}
