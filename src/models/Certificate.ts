import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ICertificate extends Document {
  user: Types.ObjectId;
  course: Types.ObjectId;
  certificateId: string;
  certificateUrl?: string;
  studentName: string;
  courseName: string;
  instructorName: string;
  completionDate: Date;
  isRevoked: boolean;
  revocationReason?: string;
  verificationUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const certificateSchema = new Schema<ICertificate>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    certificateId: { type: String, required: true, unique: true },
    certificateUrl: { type: String },
    studentName: { type: String, required: true },
    courseName: { type: String, required: true },
    instructorName: { type: String, required: true },
    completionDate: { type: Date, required: true },
    isRevoked: { type: Boolean, default: false },
    revocationReason: { type: String },
    verificationUrl: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

certificateSchema.index({ user: 1 });
certificateSchema.index({ course: 1 });
certificateSchema.index({ isRevoked: 1 });

export const Certificate: Model<ICertificate> =
  (mongoose.models.Certificate as Model<ICertificate>) ||
  mongoose.model<ICertificate>("Certificate", certificateSchema);