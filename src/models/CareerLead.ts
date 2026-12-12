import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICareerLead extends Document {
  fullName: string;
  phone: string;
  email: string;
  profession: string;
  interestedCourse: string;
  message?: string;
  status: "new" | "contacted" | "converted" | "closed";
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const careerLeadSchema = new Schema<ICareerLead>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    profession: { type: String, required: true, trim: true },
    interestedCourse: { type: String, required: true, trim: true },
    message: { type: String, trim: true },
    status: {
      type: String,
      enum: ["new", "contacted", "converted", "closed"],
      default: "new",
    },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

careerLeadSchema.index({ email: 1 });
careerLeadSchema.index({ status: 1 });
careerLeadSchema.index({ createdAt: -1 });

export const CareerLead: Model<ICareerLead> =
  (mongoose.models.CareerLead as Model<ICareerLead>) ||
  mongoose.model<ICareerLead>("CareerLead", careerLeadSchema);