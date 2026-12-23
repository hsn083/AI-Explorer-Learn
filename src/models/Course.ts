import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ICourse extends Document {
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  thumbnail: string;
  coverImage?: string;
  previewVideo?: string;
  category: Types.ObjectId;
  instructor: Types.ObjectId;
  level: "beginner" | "intermediate" | "advanced";
  language: string;
  duration: string; // e.g., "4 weeks", "10 hours"
  price?: number;
  salePrice?: number;
  accessDuration?: string;
  lifetimeAccess: boolean;
  tags: string[];
  targetAudience: string[];
  prerequisites: string[];
  visibility: "public" | "private" | "unlisted";
  isArchived: boolean;
  learningOutcomes: string[];
  requirements: string[];
  isPublished: boolean;
  isFeatured: boolean;
  isComingSoon: boolean;
  isDeletionPending: boolean;
  deletionRequestedBy?: Types.ObjectId;
  deletionRequestedAt?: Date;
  deletionLeaseId?: string;
  deletionLeaseExpiresAt?: Date;
  deletionImpactSnapshot?: Record<string, number>;
  totalLessons: number;
  totalModules: number;
  averageRating: number;
  totalReviews: number;
  totalEnrollments: number;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    shortDescription: { type: String, required: true },
    thumbnail: { type: String, required: true },
    coverImage: { type: String },
    previewVideo: { type: String },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    instructor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    language: { type: String, default: "English" },
    duration: { type: String, required: true },
    price: { type: Number, min: 0 },
    salePrice: { type: Number, min: 0 },
    accessDuration: { type: String, default: "Lifetime" },
    lifetimeAccess: { type: Boolean, default: true },
    tags: [{ type: String }],
    targetAudience: [{ type: String }],
    prerequisites: [{ type: String }],
    visibility: { type: String, enum: ["public", "private", "unlisted"], default: "public" },
    isArchived: { type: Boolean, default: false },
    learningOutcomes: [{ type: String }],
    requirements: [{ type: String }],
    isPublished: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isComingSoon: { type: Boolean, default: false },
    isDeletionPending: { type: Boolean, default: false },
    deletionRequestedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletionRequestedAt: { type: Date },
    deletionLeaseId: { type: String },
    deletionLeaseExpiresAt: { type: Date },
    deletionImpactSnapshot: { type: Schema.Types.Mixed },
    totalLessons: { type: Number, default: 0 },
    totalModules: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    totalEnrollments: { type: Number, default: 0 },
  },
  { timestamps: true }
);

courseSchema.index({ category: 1 });
courseSchema.index({ instructor: 1 });
courseSchema.index({ isPublished: 1 });
courseSchema.index({ isFeatured: 1 });
courseSchema.index({ price: 1 });
courseSchema.index({ createdAt: -1 });
courseSchema.index(
  { title: "text", description: "text" },
  { name: "title_text_description_text", default_language: "english", language_override: "_textLanguage" }
);

export const Course: Model<ICourse> =
  (mongoose.models.Course as Model<ICourse>) || mongoose.model<ICourse>("Course", courseSchema);