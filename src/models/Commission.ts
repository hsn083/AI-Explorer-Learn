import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type CommissionStatus =
  | "pending" | "approved" | "available" | "rejected" | "paid" | "reversed"
  | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "WITHDRAWAL_REQUESTED" | "PAID";

export interface ICommission extends Document {
  affiliate: Types.ObjectId;
  referral: Types.ObjectId;
  order: Types.ObjectId;
  package?: Types.ObjectId;
  course?: Types.ObjectId;
  deletedCourseSnapshot?: {
    id: string;
    title: string;
    slug: string;
    deletedAt: Date;
    deletedBy: Types.ObjectId;
  };
  saleAmount: number;
  commissionRate: number; // percentage applied
  commissionAmount: number; // full generated commission before distribution
  // Absent on historical records; their commissionAmount remains the affiliate's full share.
  affiliateShareAmount?: number;
  platformShareAmount?: number;
  affiliateSharePercent?: number;
  platformSharePercent?: number;
  status: CommissionStatus;
  paidAt?: Date;
  paidBy?: Types.ObjectId;
  reversalReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const commissionSchema = new Schema<ICommission>(
  {
    affiliate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    referral: { type: Schema.Types.ObjectId, ref: "Referral", required: true },
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    package: { type: Schema.Types.ObjectId, ref: "Package" },
    course: { type: Schema.Types.ObjectId, ref: "Course" },
    deletedCourseSnapshot: {
      id: { type: String },
      title: { type: String },
      slug: { type: String },
      deletedAt: { type: Date },
      deletedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },
    saleAmount: { type: Number, required: true, min: 0 },
    commissionRate: { type: Number, required: true, min: 0, max: 100 },
    commissionAmount: { type: Number, required: true, min: 0 },
    affiliateShareAmount: { type: Number, min: 0 },
    platformShareAmount: { type: Number, min: 0 },
    affiliateSharePercent: { type: Number, min: 0, max: 100 },
    platformSharePercent: { type: Number, min: 0, max: 100 },
    status: {
      type: String,
      enum: ["pending", "approved", "available", "rejected", "paid", "reversed", "PENDING_APPROVAL", "APPROVED", "REJECTED", "WITHDRAWAL_REQUESTED", "PAID"],
      default: "pending",
    },
    paidAt: { type: Date },
    paidBy: { type: Schema.Types.ObjectId, ref: "User" },
    reversalReason: { type: String },
  },
  { timestamps: true }
);

commissionSchema.index({ affiliate: 1 });
commissionSchema.index({ referral: 1 });
commissionSchema.index({ order: 1 });
commissionSchema.index({ status: 1 });
commissionSchema.index({ createdAt: -1 });
commissionSchema.index({ order: 1, affiliate: 1 }, { unique: true });

export const Commission: Model<ICommission> =
  (mongoose.models.Commission as Model<ICommission>) ||
  mongoose.model<ICommission>("Commission", commissionSchema);