import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IWallet extends Document {
  user: Types.ObjectId;
  availableBalance: number;
  pendingBalance: number;
  reservedWithdrawalBalance: number;
  totalEarnings: number;
  totalWithdrawals: number;
  createdAt: Date;
  updatedAt: Date;
}

const walletSchema = new Schema<IWallet>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    availableBalance: { type: Number, default: 0, min: 0 },
    pendingBalance: { type: Number, default: 0, min: 0 },
    reservedWithdrawalBalance: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
    totalWithdrawals: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const Wallet: Model<IWallet> =
  (mongoose.models.Wallet as Model<IWallet>) || mongoose.model<IWallet>("Wallet", walletSchema);