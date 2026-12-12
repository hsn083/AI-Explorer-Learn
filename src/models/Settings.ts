import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISettings extends Document {
  key: string;
  value: any;
  type: "string" | "number" | "boolean" | "object";
  category: "general" | "business" | "affiliate" | "payment" | "email" | "security";
  description?: string;
  isPublic: boolean;
  updatedAt: Date;
}

const settingsSchema = new Schema<ISettings>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: Schema.Types.Mixed, required: true },
    type: {
      type: String,
      enum: ["string", "number", "boolean", "object"],
      required: true,
    },
    category: {
      type: String,
      enum: ["general", "business", "affiliate", "payment", "email", "security"],
      required: true,
    },
    description: { type: String, trim: true },
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

settingsSchema.index({ category: 1 });
settingsSchema.index({ isPublic: 1 });

export const Settings: Model<ISettings> =
  (mongoose.models.Settings as Model<ISettings>) || mongoose.model<ISettings>("Settings", settingsSchema);