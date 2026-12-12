import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Enrollment, Lesson, LessonProgress, Module } from "@/models";
import { ensureCourseCertificate } from "@/lib/certificates";

export const dynamic = "force-dynamic";

const schema = z.object({
  lessonId: z.string().regex(/^[a-f\d]{24}$/i),
  lastPosition: z.number().min(0).max(864000).optional(),
  duration: z.number().min(0).max(864000).optional(),
  watchedSeconds: z.number().int().min(0).max(30).optional(),
  completed: z.boolean().optional(),
});

export async function POST(req: Request, { params }: { params: { courseId: string } }) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = schema.parse(await req.json());
    if (!await Course.exists({ _id: params.courseId, isDeletionPending: { $ne: true } })) {
      return NextResponse.json({ error: "Course is not available." }, { status: 404 });
    }
    const enrollment = await Enrollment.findOne({
      user: auth.user._id,
      course: params.courseId,
      status: { $in: ["active", "completed"] },
    });
    if (!enrollment) return NextResponse.json({ error: "You do not have course access." }, { status: 403 });
    if (enrollment.accessEndDate && new Date(enrollment.accessEndDate) < new Date()) {
      return NextResponse.json({ error: "Your course access has expired." }, { status: 403 });
    }
    const lesson = await Lesson.findOne({ _id: input.lessonId, course: params.courseId, isPublished: true });
    if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    const courseModule = await Module.findById(lesson.module).select("_id").lean();
    const update: Record<string, Record<string, unknown>> = {
      $setOnInsert: { user: auth.user._id, lesson: lesson._id, course: params.courseId },
    };
    if (input.lastPosition !== undefined) update.$max = { lastPosition: input.lastPosition };
    if (input.duration !== undefined) update.$set = { duration: input.duration };
    if (input.completed) {
      update.$set = { ...(update.$set || {}), isCompleted: true, completedAt: new Date() };
    }
    if (input.watchedSeconds) update.$inc = { watchTimeSeconds: input.watchedSeconds };
    if (courseModule) update.$set = { ...(update.$set || {}), module: courseModule._id };
    const progress = await LessonProgress.findOneAndUpdate(
      { user: auth.user._id, lesson: lesson._id, course: params.courseId },
      update,
      { upsert: true, new: true, runValidators: true }
    );
    if (input.completed) {
      const [requiredLessons, completedLessons] = await Promise.all([
        Lesson.distinct("_id", { course: params.courseId, isPublished: true, isRequired: true }),
        LessonProgress.distinct("lesson", { user: auth.user._id, course: params.courseId, isCompleted: true }),
      ]);
      const completedSet = new Set(completedLessons.map(String));
      const completedCount = requiredLessons.filter((id) => completedSet.has(String(id))).length;
      const totalLessons = requiredLessons.length;
      const percent = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
      enrollment.lessonsCompleted = completedCount;
      enrollment.totalLessons = totalLessons;
      enrollment.progressPercent = percent;
      if (totalLessons > 0 && percent >= 100 && enrollment.status !== "completed") {
        enrollment.status = "completed";
        enrollment.completedAt = new Date();
      }
      await enrollment.save();
    }
    if (enrollment.status === "completed") {
      await ensureCourseCertificate({
        userId: String(auth.user._id),
        userName: auth.user.name,
        courseId: params.courseId,
        enrollmentId: String(enrollment._id),
      });
    }
    const response = NextResponse.json({ success: true, progress });
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid progress." }, { status: 400 });
    console.error("Progress update error:", error);
    return NextResponse.json({ error: "Could not save progress." }, { status: 500 });
  }
}
