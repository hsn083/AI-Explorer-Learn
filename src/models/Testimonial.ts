import mongoose, { Schema, Document, Model } from "mongoose";

export type TestimonialMediaType = "image" | "video";

export interface ITestimonial extends Document {
  name: string;
  designation?: string;
  quote: string;
  rating: number;
  mediaType: TestimonialMediaType;
  mediaUrl: string;
  isPublished: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const testimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    designation: { type: String, trim: true, maxlength: 120 },
    quote: { type: String, required: true, trim: true, maxlength: 2000 },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    mediaType: { type: String, required: true, enum: ["image", "video"] },
    mediaUrl: { type: String, required: true, trim: true, maxlength: 2000 },
    isPublished: { type: Boolean, default: false },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

testimonialSchema.index({ isPublished: 1, order: 1 });

export const Testimonial: Model<ITestimonial> =
  (mongoose.models.Testimonial as Model<ITestimonial>) ||
  mongoose.model<ITestimonial>("Testimonial", testimonialSchema);
