import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Assignment, Lesson } from "@/models";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  instructions: z.string().trim().min(2).max(10000),
  dueDate: z.string().datetime().optional().or(z.literal("")),
  allowTextSubmission: z.boolean().default(true),
  allowFileSubmission: z.boolean().default(true),
});

export async function GET(_req: Request, { params }: { params: { lessonId: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const assignment = await Assignment.findOne({ lesson: params.lessonId }).lean();
  return NextResponse.json({ success: true, assignment });
}

export async function PUT(req: Request, { params }: { params: { lessonId: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    if (!(await Lesson.exists({ _id: params.lessonId }))) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    const input = schema.parse(await req.json());
    const assignment = await Assignment.findOneAndUpdate(
      { lesson: params.lessonId },
      { $set: { title: input.title, instructions: input.instructions, dueDate: input.dueDate ? new Date(input.dueDate) : undefined, allowTextSubmission: input.allowTextSubmission, allowFileSubmission: input.allowFileSubmission } },
      { upsert: true, new: true, runValidators: true }
    );
    return NextResponse.json({ success: true, assignment });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid assignment." }, { status: 400 });
    console.error("Assignment save error:", error);
    return NextResponse.json({ error: "Could not save assignment." }, { status: 500 });
  }
}
