import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Lesson, Quiz } from "@/models";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional(),
  questions: z.array(z.object({
    question: z.string().trim().min(1).max(1000),
    options: z.array(z.string().trim().min(1).max(500)).min(2),
    correctAnswers: z.array(z.number().int().min(0)).min(1),
    explanation: z.string().trim().max(2000).optional(),
  })).min(1),
  passingScore: z.number().min(0).max(100).default(70),
  attemptLimit: z.number().int().min(1).optional(),
  timeLimitMinutes: z.number().int().min(1).optional(),
  randomized: z.boolean().default(false),
  showAnswers: z.boolean().default(true),
});

export async function GET(_req: Request, { params }: { params: { lessonId: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const quiz = await Quiz.findOne({ lesson: params.lessonId }).lean();
  return NextResponse.json({ success: true, quiz });
}

export async function PUT(req: Request, { params }: { params: { lessonId: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    if (!(await Lesson.exists({ _id: params.lessonId }))) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    const input = schema.parse(await req.json());
    for (const question of input.questions) {
      if (question.correctAnswers.some((answer) => answer >= question.options.length)) {
        return NextResponse.json({ error: "A quiz correct answer is out of range." }, { status: 400 });
      }
    }
    const quiz = await Quiz.findOneAndUpdate({ lesson: params.lessonId }, { $set: input }, { upsert: true, new: true, runValidators: true });
    return NextResponse.json({ success: true, quiz });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid quiz." }, { status: 400 });
    console.error("Quiz save error:", error);
    return NextResponse.json({ error: "Could not save quiz." }, { status: 500 });
  }
}
