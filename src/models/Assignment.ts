import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IAssignment extends Document {
  lesson: Types.ObjectId;
  title: string;
  instructions: string;
  dueDate?: Date;
  allowTextSubmission: boolean;
  allowFileSubmission: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSchema = new Schema<IAssignment>({
  lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true, unique: true },
  title: { type: String, required: true },
  instructions: { type: String, required: true },
  dueDate: { type: Date },
  allowTextSubmission: { type: Boolean, default: true },
  allowFileSubmission: { type: Boolean, default: true },
}, { timestamps: true });

export const Assignment: Model<IAssignment> =
  (mongoose.models.Assignment as Model<IAssignment>) || mongoose.model<IAssignment>("Assignment", assignmentSchema);
