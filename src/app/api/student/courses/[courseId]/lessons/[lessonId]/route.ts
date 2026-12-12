import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Lesson, Enrollment, LessonProgress } from "@/models";
import { extractYoutubeVideoId, isYoutubeVideoId } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { courseId: string; lessonId: string } }) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const enrollment = await Enrollment.findOne({
    user: auth.user._id,
    course: params.courseId,
    status: { $in: ["active", "completed"] },
  }).lean();
  const course = await Course.findOne({ _id: params.courseId, isDeletionPending: { $ne: true } }).lean();
  if (!course) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  if (!enrollment && (
    !course.isPublished ||
    course.isArchived ||
    !(await Lesson.exists({ _id: params.lessonId, course: params.courseId, isPublished: true, isPreview: true }))
  )) {
    return NextResponse.json({ error: "You do not have course access." }, { status: 403 });
  }
  if (enrollment?.accessEndDate && new Date(enrollment.accessEndDate) < new Date()) {
    return NextResponse.json({ error: "Your course access has expired." }, { status: 403 });
  }
  const lesson = await Lesson.findOne({ _id: params.lessonId, course: params.courseId, isPublished: true }).lean();
  if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const progress = await LessonProgress.findOne({ user: auth.user._id, lesson: lesson._id, course: params.courseId }).lean();
  const youtubeVideoId = isYoutubeVideoId(lesson.youtubeVideoId)
    ? lesson.youtubeVideoId
    : lesson.videoProvider === "youtube" && isYoutubeVideoId(lesson.providerVideoId)
      ? lesson.providerVideoId
      : extractYoutubeVideoId(lesson.videoUrl || "") || undefined;
  const response = NextResponse.json({
    success: true,
    lesson: {
      ...lesson,
      videoUrl: undefined,
      videoUid: undefined,
      providerVideoId: undefined,
      videoProvider: undefined,
      videoProcessingStatus: undefined,
      youtubeVideoId,
      progress,
    },
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}
