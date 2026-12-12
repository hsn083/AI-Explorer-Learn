import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type OrderStatus =
  | "pending"
  | "pending_verification"
  | "approved"
  | "paid"
  | "rejected"
  | "failed"
  | "refunded"
  | "cancelled";
export type PaymentMethod = string;

export interface IOrder extends Document {
  user: Types.ObjectId;
  itemType?: "COURSE" | "PACKAGE";
  package?: Types.ObjectId;
  course?: Types.ObjectId;
  deletedCourseSnapshot?: {
    id: string;
    title: string;
    slug: string;
    deletedAt: Date;
    deletedBy: Types.ObjectId;
  };
  deletedCourseSnapshots?: Array<{
    id: string;
    title: string;
    slug: string;
    deletedAt: Date;
    deletedBy: Types.ObjectId;
  }>;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  orderNumber?: string;
  transactionId?: string;
  receiptUrl?: string;
  paymentProof?: string;
  paymentProofPublicId?: string;
  paymentProofUrl?: string;
  studentNote?: string;
  rejectionReason?: string;
  adminNotes?: string;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  invoiceNumber: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    itemType: { type: String, enum: ["COURSE", "PACKAGE"] },
    package: { type: Schema.Types.ObjectId, ref: "Package" },
    course: { type: Schema.Types.ObjectId, ref: "Course" },
    deletedCourseSnapshot: {
      id: { type: String },
      title: { type: String },
      slug: { type: String },
      deletedAt: { type: Date },
      deletedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },
    deletedCourseSnapshots: [{
      _id: false,
      id: { type: String },
      title: { type: String },
      slug: { type: String },
      deletedAt: { type: Date },
      deletedBy: { type: Schema.Types.ObjectId, ref: "User" },
    }],
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR" },
    paymentMethod: { type: String, default: "manual" },
    status: {
      type: String,
      enum: ["pending", "pending_verification", "approved", "paid", "rejected", "failed", "refunded", "cancelled"],
      default: "pending",
    },
    orderNumber: { type: String, unique: true, sparse: true },
    transactionId: { type: String },
    receiptUrl: { type: String },
    paymentProof: { type: String },
    paymentProofPublicId: { type: String },
    paymentProofUrl: { type: String },
    studentNote: { type: String },
    rejectionReason: { type: String },
    adminNotes: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
    verifiedAt: { type: Date },
    invoiceNumber: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1 });
orderSchema.index({ package: 1 });
orderSchema.index({ course: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ paymentMethod: 1 });
orderSchema.index({ user: 1, status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

export const Order: Model<IOrder> =
  (mongoose.models.Order as Model<IOrder>) || mongoose.model<IOrder>("Order", orderSchema);