import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type LessonType = "video" | "text" | "pdf" | "quiz" | "assignment" | "mixed" | "download";

export interface ILesson extends Document {
  module: Types.ObjectId;
  course: Types.ObjectId;
  title: string;
  slug: string;
  description?: string;
  type: LessonType;
  lessonType?: LessonType;
  videoUrl?: string; // Original YouTube URL; legacy records may use other providers
  videoDuration?: number; // seconds
  textContent?: string;
  order: number;
  duration: string; // e.g., "15:30"
  isPreview: boolean;
  isRequired: boolean;
  resources: { name: string; url: string }[];
  videoProvider?: "cloudflare" | "youtube" | "vimeo";
  providerVideoId?: string;
  youtubeVideoId?: string;
  videoUid?: string;
  videoThumbnail?: string;
  videoProcessingStatus?: "pending" | "uploading" | "processing" | "ready" | "error";
  isPublished: boolean;
  richTextContent?: string;
  externalLinks?: { title: string; url: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<ILesson>(
  {
    module: { type: Schema.Types.ObjectId, ref: "Module", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true, default: "lesson" },
    description: { type: String, trim: true },
    type: {
      type: String,
      enum: ["video", "text", "pdf", "quiz", "assignment", "mixed", "download"],
      default: "video",
    },
    lessonType: { type: String, enum: ["video", "text", "pdf", "quiz", "assignment", "mixed", "download"] },
    videoUrl: { type: String },
    videoDuration: { type: Number },
    textContent: { type: String },
    order: { type: Number, required: true },
    duration: { type: String, default: "0:00" },
    isPreview: { type: Boolean, default: false },
    isRequired: { type: Boolean, default: true },
    resources: [{ name: String, url: String }],
    videoProvider: { type: String, enum: ["cloudflare", "youtube", "vimeo"] },
    providerVideoId: { type: String },
    youtubeVideoId: { type: String },
    videoUid: { type: String },
    videoThumbnail: { type: String },
    videoProcessingStatus: { type: String, enum: ["pending", "uploading", "processing", "ready", "error"] },
    isPublished: { type: Boolean, default: true },
    richTextContent: { type: String, default: "" },
    externalLinks: [{ title: String, url: String }],
  },
  { timestamps: true }
);

lessonSchema.index({ module: 1, order: 1 });
lessonSchema.index({ course: 1 });
lessonSchema.index({ isPreview: 1 });
lessonSchema.index({ course: 1, module: 1, order: 1 });

export const Lesson: Model<ILesson> =
  (mongoose.models.Lesson as Model<ILesson>) || mongoose.model<ILesson>("Lesson", lessonSchema);