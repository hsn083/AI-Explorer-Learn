import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type WithdrawalStatus =
  | "pending" | "processing" | "approved" | "paid" | "rejected"
  | "PENDING_ADMIN_REVIEW" | "APPROVED" | "PAID" | "REJECTED";

export interface IWithdrawalRequest extends Document {
  user: Types.ObjectId;
  wallet: Types.ObjectId;
  amount: number;
  paymentMethod: string;
  accountTitle: string;
  accountNumber: string;
  additionalInfo?: string;
  status: WithdrawalStatus;
  adminNotes?: string;
  processedBy?: Types.ObjectId;
  processedAt?: Date;
  transactionReference?: string;
  createdAt: Date;
  updatedAt: Date;
}

const withdrawalRequestSchema = new Schema<IWithdrawalRequest>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    wallet: { type: Schema.Types.ObjectId, ref: "Wallet", required: true },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    accountTitle: { type: String, required: true },
    accountNumber: { type: String, required: true },
    additionalInfo: { type: String },
    status: {
      type: String,
      enum: ["pending", "processing", "approved", "paid", "rejected", "PENDING_ADMIN_REVIEW", "APPROVED", "PAID", "REJECTED"],
      default: "pending",
    },
    adminNotes: { type: String },
    processedBy: { type: Schema.Types.ObjectId, ref: "User" },
    processedAt: { type: Date },
    transactionReference: { type: String },
  },
  { timestamps: true }
);

withdrawalRequestSchema.index({ user: 1 });
withdrawalRequestSchema.index({ status: 1 });
withdrawalRequestSchema.index({ createdAt: -1 });

export const WithdrawalRequest: Model<IWithdrawalRequest> =
  (mongoose.models.WithdrawalRequest as Model<IWithdrawalRequest>) ||
  mongoose.model<IWithdrawalRequest>("WithdrawalRequest", withdrawalRequestSchema);