import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type PaymentStatus = "pending" | "approved" | "rejected" | "refunded";

export interface IPayment extends Document {
  order: Types.ObjectId;
  user: Types.ObjectId;
  amount: number;
  currency: string;
  method: string;
  status: PaymentStatus;
  transactionId?: string;
  receiptUrl?: string;
  proofFileName?: string;
  proofPublicId?: string;
  proofUrl?: string;
  proofMimeType?: string;
  studentNote?: string;
  adminNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR" },
    method: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "refunded"],
      default: "pending",
    },
    transactionId: { type: String },
    receiptUrl: { type: String },
    proofFileName: { type: String },
    proofPublicId: { type: String },
    proofUrl: { type: String },
    proofMimeType: { type: String },
    studentNote: { type: String, trim: true, maxlength: 1000 },
    adminNotes: { type: String },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ order: 1 });
paymentSchema.index({ order: 1, status: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
paymentSchema.index({ user: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ createdAt: -1 });

export const Payment: Model<IPayment> =
  (mongoose.models.Payment as Model<IPayment>) || mongoose.model<IPayment>("Payment", paymentSchema);