import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ILessonProgress extends Document {
  user: Types.ObjectId;
  lesson: Types.ObjectId;
  course: Types.ObjectId;
  isCompleted: boolean;
  watchTimeSeconds: number;
  lastPosition: number;
  duration: number;
  module?: Types.ObjectId;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const lessonProgressSchema = new Schema<ILessonProgress>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    isCompleted: { type: Boolean, default: false },
    watchTimeSeconds: { type: Number, default: 0 },
    lastPosition: { type: Number, default: 0, min: 0 },
    duration: { type: Number, default: 0, min: 0 },
    module: { type: Schema.Types.ObjectId, ref: "Module" },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

lessonProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });
lessonProgressSchema.index({ user: 1, course: 1 });
lessonProgressSchema.index({ lesson: 1 });

export const LessonProgress: Model<ILessonProgress> =
  (mongoose.models.LessonProgress as Model<ILessonProgress>) ||
  mongoose.model<ILessonProgress>("LessonProgress", lessonProgressSchema);