import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IVideoAsset extends Document {
  provider: "cloudflare";
  providerVideoId: string;
  lesson?: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  duration?: number;
  thumbnail?: string;
  processingStatus: "pending" | "uploading" | "processing" | "ready" | "error";
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const videoAssetSchema = new Schema<IVideoAsset>({
  provider: { type: String, enum: ["cloudflare"], required: true, default: "cloudflare" },
  providerVideoId: { type: String, required: true, unique: true },
  lesson: { type: Schema.Types.ObjectId, ref: "Lesson" },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  duration: { type: Number },
  thumbnail: { type: String },
  processingStatus: { type: String, enum: ["pending", "uploading", "processing", "ready", "error"], default: "pending" },
  metadata: { type: Schema.Types.Mixed },
}, { timestamps: true });

videoAssetSchema.index({ lesson: 1 });
videoAssetSchema.index({ processingStatus: 1 });

export const VideoAsset: Model<IVideoAsset> =
  (mongoose.models.VideoAsset as Model<IVideoAsset>) || mongoose.model<IVideoAsset>("VideoAsset", videoAssetSchema);
