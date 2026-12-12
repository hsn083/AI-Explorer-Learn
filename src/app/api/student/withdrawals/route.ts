import { NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Settings, Wallet, WalletTransaction, WithdrawalRequest } from "@/models";
import { getWalletFinancials, syncWalletRecord, WITHDRAWAL_RESERVED_STATUSES } from "@/lib/wallet-financials";
import { SUPPORT_PHONE } from "@/lib/contact-info";

export const dynamic = "force-dynamic";

const schema = z.object({
  amount: z.number().finite().positive(),
  paymentMethod: z.enum(["JazzCash", "Easypaisa", "Bank Transfer"]),
  accountHolder: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().min(4).max(120),
  mobileNumber: z.string().trim().max(30).optional(),
  additionalInfo: z.string().trim().max(1000).optional(),
});

export async function GET() {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const [wallet, financials, withdrawals, transactions] = await Promise.all([
    Wallet.findOne({ user: auth.user._id }).lean(),
    getWalletFinancials(auth.user._id),
    WithdrawalRequest.find({ user: auth.user._id }).sort({ createdAt: -1 }).lean(),
    WalletTransaction.find({ user: auth.user._id }).sort({ createdAt: -1 }).lean(),
  ]);
  const minimumSetting = await Settings.findOne({ key: "minimumWithdrawalAmount" }).select("value").lean();
  const minimum = typeof minimumSetting?.value === "number" ? minimumSetting.value : 500;
  const response = NextResponse.json({
    success: true,
    wallet: {
      ...(wallet || {}),
      ...financials,
    },
    financials,
    withdrawals,
    transactions,
    minimumWithdrawalAmount: minimum,
    whatsappNumber: SUPPORT_PHONE,
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function POST(req: Request) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = schema.parse(await req.json());
    const minimumSetting = await Settings.findOne({ key: "minimumWithdrawalAmount" }).select("value").lean();
    const minimum = typeof minimumSetting?.value === "number" ? minimumSetting.value : 500;
    const amount = Math.round(input.amount * 100) / 100;
    if (amount < minimum) return NextResponse.json({ error: `Minimum withdrawal amount is ${minimum}.` }, { status: 400 });
    const session = await mongoose.startSession();
    let withdrawal: any;
    try {
      await session.withTransaction(async () => {
        const existing = await WithdrawalRequest.findOne({
          user: auth.user._id,
          status: { $in: WITHDRAWAL_RESERVED_STATUSES },
        }).session(session);
        if (existing) throw new Error("You already have a withdrawal request awaiting processing.");

        const financials = await getWalletFinancials(auth.user._id, session);
        if (amount > financials.availableBalance) throw new Error("Insufficient available balance.");
        const { wallet } = await syncWalletRecord(auth.user._id, session);
        const reserved = await Wallet.findOneAndUpdate(
          { _id: wallet._id, availableBalance: { $gte: amount } },
          { $inc: { availableBalance: -amount, reservedWithdrawalBalance: amount } },
          { new: true, session }
        );
        if (!reserved) throw new Error("Insufficient available balance.");

        [withdrawal] = await WithdrawalRequest.create([{
          user: auth.user._id,
          wallet: wallet._id,
          amount,
          paymentMethod: input.paymentMethod,
          accountTitle: input.accountHolder,
          accountNumber: input.accountNumber,
          additionalInfo: input.mobileNumber ? `Mobile: ${input.mobileNumber}${input.additionalInfo ? ` | ${input.additionalInfo}` : ""}` : input.additionalInfo,
          status: "PENDING_ADMIN_REVIEW",
        }], { session });
        await WalletTransaction.create([{
          user: auth.user._id,
          wallet: wallet._id,
          type: "withdrawal_reserved",
          amount,
          balanceBefore: financials.availableBalance,
          balanceAfter: financials.availableBalance - amount,
          status: "pending",
          description: `Funds reserved for withdrawal request ${withdrawal._id}`,
          referenceId: withdrawal._id,
          referenceModel: "WithdrawalRequest",
        }], { session });
        await syncWalletRecord(auth.user._id, session);
      });
    } finally {
      await session.endSession();
    }

    const phone = SUPPORT_PHONE.replace(/\D/g, "");
    const message = [
      "Hello, I want to withdraw my affiliate commission.",
      "",
      `Request ID: ${withdrawal._id}`,
      `Student: ${auth.user.name}`,
      `Student ID: ${auth.user._id}`,
      `Amount: ${amount}`,
      `Payment Method: ${input.paymentMethod}`,
      `Account Holder: ${input.accountHolder}`,
      `Account Details: ${input.accountNumber}${input.mobileNumber ? ` | Mobile: ${input.mobileNumber}` : ""}`,
    ].join("\n");
    const response = NextResponse.json({
      success: true,
      withdrawal,
      whatsappUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : "",
      message,
    }, { status: 201 });
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid withdrawal." }, { status: 400 });
    if (error instanceof Error && (error.message.includes("Insufficient") || error.message.includes("already have"))) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Withdrawal request error:", error);
    return NextResponse.json({ error: "Could not create withdrawal request." }, { status: 500 });
  }
}
