import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type WalletTransactionType =
  | "commission_credit"
  | "withdrawal"
  | "withdrawal_reserved"
  | "withdrawal_paid"
  | "withdrawal_refunded"
  | "refund"
  | "adjustment"
  | "deposit";

export type WalletTransactionStatus = "pending" | "completed" | "failed" | "reversed";

export interface IWalletTransaction extends Document {
  user: Types.ObjectId;
  wallet: Types.ObjectId;
  type: WalletTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  status: WalletTransactionStatus;
  description: string;
  referenceId?: Types.ObjectId; // commission ID, withdrawal ID, etc.
  referenceModel?: string;
  createdAt: Date;
  updatedAt: Date;
}

const walletTransactionSchema = new Schema<IWalletTransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    wallet: { type: Schema.Types.ObjectId, ref: "Wallet", required: true },
    type: {
      type: String,
      enum: ["commission_credit", "withdrawal", "withdrawal_reserved", "withdrawal_paid", "withdrawal_refunded", "refund", "adjustment", "deposit"],
      required: true,
    },
    amount: { type: Number, required: true },
    balanceBefore: { type: Number, required: true, min: 0 },
    balanceAfter: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "reversed"],
      default: "completed",
    },
    description: { type: String, required: true },
    referenceId: { type: Schema.Types.ObjectId },
    referenceModel: { type: String },
  },
  { timestamps: true }
);

walletTransactionSchema.index({ user: 1 });
walletTransactionSchema.index({ wallet: 1 });
walletTransactionSchema.index({ type: 1 });
walletTransactionSchema.index({ status: 1 });
walletTransactionSchema.index({ createdAt: -1 });
walletTransactionSchema.index(
  { referenceModel: 1, referenceId: 1, type: 1 },
  { unique: true, partialFilterExpression: { referenceModel: { $exists: true }, referenceId: { $exists: true } } }
);

export const WalletTransaction: Model<IWalletTransaction> =
  (mongoose.models.WalletTransaction as Model<IWalletTransaction>) ||
  mongoose.model<IWalletTransaction>("WalletTransaction", walletTransactionSchema);