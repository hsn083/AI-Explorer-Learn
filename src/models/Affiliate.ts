import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type AffiliateStatus = "pending" | "approved" | "suspended" | "rejected";

export interface IAffiliate extends Document {
  user: Types.ObjectId;
  status: AffiliateStatus;
  commissionRate: number; // percentage
  totalReferrals: number;
  totalSales: number;
  totalEarnings: number;
  pendingCommissions: number;
  approvedCommissions: number;
  paidCommissions: number;
  appliedAt: Date;
  approvedAt?: Date;
  approvedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const affiliateSchema = new Schema<IAffiliate>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    status: {
      type: String,
      enum: ["pending", "approved", "suspended", "rejected"],
      default: "pending",
    },
    commissionRate: { type: Number, default: 20, min: 0, max: 100 },
    totalReferrals: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    pendingCommissions: { type: Number, default: 0 },
    approvedCommissions: { type: Number, default: 0 },
    paidCommissions: { type: Number, default: 0 },
    appliedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

affiliateSchema.index({ status: 1 });

export const Affiliate: Model<IAffiliate> =
  (mongoose.models.Affiliate as Model<IAffiliate>) ||
  mongoose.model<IAffiliate>("Affiliate", affiliateSchema);