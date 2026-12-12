import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPackage extends Document {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  image: string;
  price: number;
  discountedPrice?: number;
  currency: string;
  includedCourses: string[]; // course IDs or titles
  features: string[];
  accessDuration: string; // e.g., "Lifetime", "1 year", "6 months"
  affiliateEligible: boolean;
  affiliateCommissionRate?: number; // custom rate, overrides default
  isPublished: boolean;
  isFeatured: boolean;
  totalStudents: number;
  createdAt: Date;
  updatedAt: Date;
}

const packageSchema = new Schema<IPackage>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    shortDescription: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    discountedPrice: { type: Number, min: 0 },
    currency: { type: String, default: "PKR" },
    includedCourses: [{ type: String }],
    features: [{ type: String }],
    accessDuration: { type: String, default: "Lifetime" },
    affiliateEligible: { type: Boolean, default: true },
    affiliateCommissionRate: { type: Number, min: 0, max: 100 },
    isPublished: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    totalStudents: { type: Number, default: 0 },
  },
  { timestamps: true }
);

packageSchema.index({ isPublished: 1 });
packageSchema.index({ isFeatured: 1 });
packageSchema.index({ price: 1 });
packageSchema.index({ affiliateEligible: 1 });

export const Package: Model<IPackage> =
  (mongoose.models.Package as Model<IPackage>) || mongoose.model<IPackage>("Package", packageSchema);