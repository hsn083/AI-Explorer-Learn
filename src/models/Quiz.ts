import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IQuiz extends Document {
  lesson: Types.ObjectId;
  title: string;
  description?: string;
  questions: Array<{ question: string; options: string[]; correctAnswers: number[]; explanation?: string }>;
  passingScore: number;
  attemptLimit?: number;
  timeLimitMinutes?: number;
  randomized: boolean;
  showAnswers: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const quizSchema = new Schema<IQuiz>({
  lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String },
  questions: [{
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswers: [{ type: Number, required: true }],
    explanation: { type: String },
  }],
  passingScore: { type: Number, default: 70, min: 0, max: 100 },
  attemptLimit: { type: Number, min: 1 },
  timeLimitMinutes: { type: Number, min: 1 },
  randomized: { type: Boolean, default: false },
  showAnswers: { type: Boolean, default: true },
}, { timestamps: true });

export const Quiz: Model<IQuiz> =
  (mongoose.models.Quiz as Model<IQuiz>) || mongoose.model<IQuiz>("Quiz", quizSchema);
