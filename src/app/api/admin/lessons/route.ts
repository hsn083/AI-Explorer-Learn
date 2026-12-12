import { NextResponse } from "next/server";
import type { FilterQuery } from "mongoose";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Lesson, Module, type ILesson } from "@/models";

export const dynamic = "force-dynamic";

const objectIdPattern = /^[a-f\d]{24}$/i;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function GET(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  const params = new URL(req.url).searchParams;
  const search = (params.get("search") || "").trim().slice(0, 100);
  const courseId = params.get("courseId") || "";
  const moduleId = params.get("moduleId") || "";
  const status = params.get("status") || "all";

  if (courseId && !objectIdPattern.test(courseId)) return json({ error: "Invalid course filter." }, 400);
  if (moduleId && !objectIdPattern.test(moduleId)) return json({ error: "Invalid module filter." }, 400);
  if (!["all", "published", "draft"].includes(status)) return json({ error: "Invalid lesson status filter." }, 400);

  try {
    await dbConnect();
    const filter: FilterQuery<ILesson> = {};
    if (courseId) filter.course = courseId;
    if (moduleId) filter.module = moduleId;
    if (status === "published") filter.isPublished = true;
    if (status === "draft") filter.isPublished = false;

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matcher = new RegExp(escapedSearch, "i");
      const [matchingCourses, matchingModules] = await Promise.all([
        Course.find({ title: matcher, isDeletionPending: { $ne: true } }).select("_id").lean(),
        Module.find({ title: matcher }).select("_id").lean(),
      ]);
      const matchingIds = {
        courses: matchingCourses.map((course) => course._id),
        modules: matchingModules.map((module) => module._id),
      };
      const searchConditions: FilterQuery<ILesson>[] = [
        { title: matcher },
        { slug: matcher },
        { description: matcher },
      ];
      if (matchingIds.courses.length) searchConditions.push({ course: { $in: matchingIds.courses } });
      if (matchingIds.modules.length) searchConditions.push({ module: { $in: matchingIds.modules } });
      filter.$or = searchConditions;
    }

    const [courses, modules, lessons, totalLessons, publishedLessons, draftLessons] = await Promise.all([
      Course.find({ isDeletionPending: { $ne: true } }).select("_id title").sort({ title: 1 }).lean(),
      Module.find(courseId ? { course: courseId } : {}).select("_id course title order isVisible").sort({ course: 1, order: 1 }).lean(),
      Lesson.find(filter)
        .select("_id course module title slug description type lessonType videoUrl videoDuration youtubeVideoId providerVideoId videoProvider videoUid duration isPreview isPublished richTextContent resources externalLinks order updatedAt")
        .populate("course", "title")
        .populate("module", "title order")
        .sort({ course: 1, module: 1, order: 1, updatedAt: -1 })
        .lean(),
      Lesson.countDocuments(),
      Lesson.countDocuments({ isPublished: true }),
      Lesson.countDocuments({ isPublished: false }),
    ]);

    return json({
      success: true,
      courses,
      modules,
      lessons,
      stats: {
        courses: await Course.countDocuments(),
        modules: await Module.countDocuments(),
        lessons: totalLessons,
        publishedLessons,
        draftLessons,
      },
    });
  } catch (error) {
    console.error("Admin lessons list error:", error);
    return json({ error: "Could not load lessons." }, 500);
  }
}
