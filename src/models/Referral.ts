import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IReferral extends Document {
  referrer: Types.ObjectId; // affiliate/user who shares the link
  referred: Types.ObjectId; // user who signed up using the link
  referralCode: string;
  registrationDate: Date;
  firstPurchaseDate?: Date;
  firstPurchaseAmount?: number;
  commissionEarned: number;
  commissionStatus: "pending" | "approved" | "rejected" | "paid" | "reversed";
  createdAt: Date;
  updatedAt: Date;
}

const referralSchema = new Schema<IReferral>(
  {
    referrer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    referred: { type: Schema.Types.ObjectId, ref: "User", required: true },
    referralCode: { type: String, required: true, uppercase: true },
    registrationDate: { type: Date, default: Date.now },
    firstPurchaseDate: { type: Date },
    firstPurchaseAmount: { type: Number, min: 0 },
    commissionEarned: { type: Number, default: 0 },
    commissionStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "paid", "reversed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

referralSchema.index({ referrer: 1 });
referralSchema.index({ referred: 1 }, { unique: true }); // one referral per user
referralSchema.index({ referralCode: 1 });
referralSchema.index({ commissionStatus: 1 });

export const Referral: Model<IReferral> =
  (mongoose.models.Referral as Model<IReferral>) ||
  mongoose.model<IReferral>("Referral", referralSchema);