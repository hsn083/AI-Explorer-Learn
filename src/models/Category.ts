import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICategory extends Document {
  name: string;
  slug: string;
  description?: string;
  image?: string;
  color?: string;
  isActive: boolean;
  sortOrder: number;
  courseCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    image: { type: String },
    color: { type: String, default: "#2563EB" },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    courseCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

categorySchema.index({ isActive: 1 });
categorySchema.index({ sortOrder: 1 });

export const Category: Model<ICategory> =
  (mongoose.models.Category as Model<ICategory>) ||
  mongoose.model<ICategory>("Category", categorySchema);