import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Module, Lesson, LessonProgress, Quiz, Assignment } from "@/models";
import { extractYoutubeVideoId } from "@/lib/youtube";

export const dynamic = "force-dynamic";

const httpUrlSchema = z.string().trim().url().max(2000).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}, "Resource URLs must use HTTP or HTTPS.");

const lessonSchema = z.object({
  action: z.enum(["create", "update", "delete", "reorder"]),
  lessonId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  moduleId: z.string().regex(/^[a-f\d]{24}$/i),
  targetModuleId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  title: z.string().trim().min(2).max(180).optional(),
  slug: z.string().trim().min(1).regex(/^[a-z0-9-]+$/).max(180).optional(),
  description: z.string().trim().max(5000).optional(),
  richTextContent: z.string().max(100000).optional(),
  lessonType: z.enum(["video", "text", "pdf", "quiz", "assignment", "mixed", "download"]).optional(),
  videoUrl: z.string().trim().max(2000).optional(),
  duration: z.string().trim().max(20).optional(),
  videoDuration: z.number().int().min(0).optional(),
  isPreview: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isRequired: z.boolean().optional(),
  resources: z.array(z.object({ name: z.string().trim().min(1).max(200), url: httpUrlSchema })).max(50).optional(),
  externalLinks: z.array(z.object({ title: z.string().trim().min(1).max(200), url: httpUrlSchema })).max(50).optional(),
  order: z.number().int().min(0).optional(),
  orderIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1).max(500).optional(),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = lessonSchema.parse(await req.json());
    const youtubeVideoId = input.videoUrl ? extractYoutubeVideoId(input.videoUrl) : undefined;
    if (input.videoUrl && !youtubeVideoId) {
      return NextResponse.json(
        { error: "Enter a valid YouTube video URL (watch, Shorts, or youtu.be)." },
        { status: 400 }
      );
    }
    if (!(await Module.exists({ _id: input.moduleId, course: params.id })) || !(await Course.exists({ _id: params.id, isDeletionPending: { $ne: true } }))) {
      return NextResponse.json({ error: "Module or course not found." }, { status: 404 });
    }
    if (input.action === "reorder") {
      if (!input.orderIds?.length) return NextResponse.json({ error: "Lesson order is required." }, { status: 400 });
      if (new Set(input.orderIds).size !== input.orderIds.length) {
        return NextResponse.json({ error: "Lesson order contains duplicate IDs." }, { status: 400 });
      }
      const [lessonCount, moduleLessonCount] = await Promise.all([
        Lesson.countDocuments({ _id: { $in: input.orderIds }, course: params.id, module: input.moduleId }),
        Lesson.countDocuments({ course: params.id, module: input.moduleId }),
      ]);
      if (lessonCount !== input.orderIds.length || moduleLessonCount !== input.orderIds.length) {
        return NextResponse.json({ error: "Lesson order must include every lesson in this module exactly once." }, { status: 400 });
      }
      await Lesson.bulkWrite(input.orderIds.map((id, index) => ({
        updateOne: { filter: { _id: id, course: params.id, module: input.moduleId }, update: { $set: { order: index } } },
      })));
      return NextResponse.json({ success: true });
    }
    if (input.action === "create") {
      if (!input.title) return NextResponse.json({ error: "Lesson title is required." }, { status: 400 });
      const count = await Lesson.countDocuments({ course: params.id, module: input.moduleId });
      const lastLesson = await Lesson.findOne({ course: params.id, module: input.moduleId }).sort({ order: -1 }).select("order").lean();
      const generatedSlug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const baseSlug = input.slug || generatedSlug || `lesson-${count + 1}`;
      if (await Lesson.exists({ course: params.id, slug: baseSlug })) {
        return NextResponse.json({ error: "A lesson with this slug already exists in the course." }, { status: 409 });
      }
      const lesson = await Lesson.create({
        course: params.id, module: input.moduleId, title: input.title, slug: baseSlug,
        description: input.description, richTextContent: input.richTextContent,
        type: input.lessonType || "video", lessonType: input.lessonType || "video",
        videoUrl: input.videoUrl, youtubeVideoId, videoProvider: youtubeVideoId ? "youtube" : undefined,
        duration: input.duration || "0:00", videoDuration: input.videoDuration,
        isPreview: input.isPreview || false, isPublished: input.isPublished !== false,
        isRequired: input.isRequired !== false, resources: input.resources || [],
        externalLinks: input.externalLinks || [], order: input.order ?? (lastLesson?.order ?? -1) + 1,
      });
      await Module.updateOne({ _id: input.moduleId }, { $inc: { totalLessons: 1 } });
      await Course.updateOne({ _id: params.id }, { $inc: { totalLessons: 1 } });
      return NextResponse.json({ success: true, lesson }, { status: 201 });
    }
    if (!input.lessonId) return NextResponse.json({ error: "Lesson ID is required." }, { status: 400 });
    const lesson = await Lesson.findOne({ _id: input.lessonId, course: params.id, module: input.moduleId });
    if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    if (input.action === "delete") {
      if (await LessonProgress.exists({ lesson: lesson._id })) {
        lesson.isPublished = false;
        await lesson.save();
        return NextResponse.json({ success: true, archived: true });
      }
      await Promise.all([Quiz.deleteMany({ lesson: lesson._id }), Assignment.deleteMany({ lesson: lesson._id }), lesson.deleteOne()]);
      await Module.updateOne({ _id: input.moduleId }, { $inc: { totalLessons: -1 } });
      await Course.updateOne({ _id: params.id }, { $inc: { totalLessons: -1 } });
      return NextResponse.json({ success: true });
    }
    const editable = ["title","slug","description","richTextContent","duration","videoDuration","isPreview","isPublished","isRequired","resources","externalLinks","order"] as const;
    for (const key of editable) if ((input as any)[key] !== undefined) (lesson as any)[key] = (input as any)[key];
    if (input.slug && await Lesson.exists({ _id: { $ne: lesson._id }, course: params.id, slug: input.slug })) {
      return NextResponse.json({ error: "A lesson with this slug already exists in the course." }, { status: 409 });
    }
    if (input.targetModuleId && input.targetModuleId !== input.moduleId) {
      const targetModule = await Module.findOne({ _id: input.targetModuleId, course: params.id }).select("_id").lean();
      if (!targetModule) return NextResponse.json({ error: "Target module does not belong to this course." }, { status: 400 });
      lesson.module = targetModule._id;
    }
    if (input.videoUrl !== undefined) {
      if (youtubeVideoId) {
        lesson.videoUrl = input.videoUrl;
        lesson.youtubeVideoId = youtubeVideoId;
        lesson.videoProvider = "youtube";
      } else {
        lesson.videoUrl = undefined;
        lesson.youtubeVideoId = undefined;
        lesson.providerVideoId = undefined;
        lesson.videoProvider = undefined;
        lesson.videoThumbnail = undefined;
      }
    }
    if (input.lessonType) { lesson.type = input.lessonType; lesson.lessonType = input.lessonType; }
    await lesson.save();
    if (String(lesson.module) !== input.moduleId) {
      await Promise.all([
        Module.updateOne({ _id: input.moduleId, course: params.id }, { $inc: { totalLessons: -1 } }),
        Module.updateOne({ _id: lesson.module, course: params.id }, { $inc: { totalLessons: 1 } }),
      ]);
    }
    return NextResponse.json({ success: true, lesson });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid lesson." }, { status: 400 });
    console.error("Curriculum lesson error:", error);
    return NextResponse.json({ error: "Could not update lesson." }, { status: 500 });
  }
}
