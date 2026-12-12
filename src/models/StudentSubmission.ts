import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IStudentSubmission extends Document {
  assignment: Types.ObjectId;
  student: Types.ObjectId;
  submissionText?: string;
  attachmentReferences: string[];
  grade?: number;
  feedback?: string;
  status: "submitted" | "graded" | "returned";
  createdAt: Date;
  updatedAt: Date;
}

const submissionSchema = new Schema<IStudentSubmission>({
  assignment: { type: Schema.Types.ObjectId, ref: "Assignment", required: true },
  student: { type: Schema.Types.ObjectId, ref: "User", required: true },
  submissionText: { type: String },
  attachmentReferences: [{ type: String }],
  grade: { type: Number, min: 0, max: 100 },
  feedback: { type: String },
  status: { type: String, enum: ["submitted", "graded", "returned"], default: "submitted" },
}, { timestamps: true });

submissionSchema.index({ assignment: 1, student: 1 });

export const StudentSubmission: Model<IStudentSubmission> =
  (mongoose.models.StudentSubmission as Model<IStudentSubmission>) || mongoose.model<IStudentSubmission>("StudentSubmission", submissionSchema);
