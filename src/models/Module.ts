import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IModule extends Document {
  course: Types.ObjectId;
  title: string;
  description?: string;
  order: number;
  totalLessons: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const moduleSchema = new Schema<IModule>(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    order: { type: Number, required: true },
    totalLessons: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

moduleSchema.index({ course: 1, order: 1 });
moduleSchema.index({ course: 1 });

export const Module: Model<IModule> =
  (mongoose.models.Module as Model<IModule>) || mongoose.model<IModule>("Module", moduleSchema);