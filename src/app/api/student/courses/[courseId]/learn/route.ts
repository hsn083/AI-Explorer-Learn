import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Module, Lesson, Enrollment, LessonProgress } from "@/models";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { courseId: string } }) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const enrollment = await Enrollment.findOne({
    user: auth.user._id,
    course: params.courseId,
    status: { $in: ["active", "completed"] },
  }).lean();
  const course = await Course.findOne({ _id: params.courseId, isDeletionPending: { $ne: true } }).lean();
  if (!course) return NextResponse.json({ error: "Course is not available." }, { status: 404 });
  if (!enrollment && (
    !course.isPublished ||
    course.isArchived ||
    !await Lesson.exists({ course: params.courseId, isPreview: true, isPublished: true })
  )) {
    return NextResponse.json({ error: "You do not have access to this course." }, { status: 403 });
  }
  if (enrollment?.accessEndDate && new Date(enrollment.accessEndDate) < new Date()) {
    return NextResponse.json({ error: "Your course access has expired." }, { status: 403 });
  }
  const [modules, lessons, progress] = await Promise.all([
    Module.find({ course: params.courseId, isVisible: true }).sort({ order: 1 }).lean(),
    Lesson.find(enrollment
      ? { course: params.courseId, isPublished: true }
      : { course: params.courseId, isPublished: true, isPreview: true }).sort({ module: 1, order: 1 }).lean(),
    LessonProgress.find({ user: auth.user._id, course: params.courseId }).lean(),
  ]);
  const progressByLesson = new Map(progress.map((item: any) => [String(item.lesson), item]));
  const response = NextResponse.json({
    success: true,
    course,
    enrollment,
    modules: modules.map((module: any) => ({
      ...module,
      lessons: lessons
        .filter((lesson: any) => String(lesson.module) === String(module._id))
        .map((lesson: any) => ({
          _id: lesson._id,
          title: lesson.title,
          slug: lesson.slug,
          description: lesson.description,
          lessonType: lesson.lessonType || lesson.type,
          duration: lesson.duration,
          isPreview: lesson.isPreview,
          isPublished: lesson.isPublished,
          progress: progressByLesson.get(String(lesson._id)) || null,
        })),
    })),
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}
