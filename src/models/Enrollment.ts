import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type EnrollmentStatus = "active" | "completed" | "suspended" | "revoked";

export interface IEnrollment extends Document {
  user: Types.ObjectId;
  course: Types.ObjectId;
  package?: Types.ObjectId;
  order?: Types.ObjectId;
  status: EnrollmentStatus;
  progressPercent: number;
  lessonsCompleted: number;
  totalLessons: number;
  completedAt?: Date;
  certificateId?: string;
  enrolledAt: Date;
  accessEndDate?: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<IEnrollment>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    package: { type: Schema.Types.ObjectId, ref: "Package" },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    status: {
      type: String,
      enum: ["active", "completed", "suspended", "revoked"],
      default: "active",
    },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    lessonsCompleted: { type: Number, default: 0 },
    totalLessons: { type: Number, default: 0 },
    completedAt: { type: Date },
    certificateId: { type: String },
    enrolledAt: { type: Date, default: Date.now },
    accessEndDate: { type: Date },
  },
  { timestamps: true }
);

enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ user: 1, status: 1 });
enrollmentSchema.index({ course: 1 });
enrollmentSchema.index({ package: 1 });
enrollmentSchema.index({ status: 1 });

export const Enrollment: Model<IEnrollment> =
  (mongoose.models.Enrollment as Model<IEnrollment>) ||
  mongoose.model<IEnrollment>("Enrollment", enrollmentSchema);