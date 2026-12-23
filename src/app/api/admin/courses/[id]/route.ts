import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  Assignment,
  Category,
  Course,
  Lesson,
  Module,
  Package,
  Quiz,
  User,
  VideoAsset,
} from "@/models";
import { inspectCourseDeletion } from "@/lib/course-deletion";
import {
  PermanentCourseDeletionError,
  permanentlyDeleteCourse,
} from "@/lib/permanent-course-deletion";

const courseSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(10).max(20000),
  shortDescription: z.string().trim().min(5).max(300),
  thumbnail: z.string().trim().min(1).max(1000),
  coverImage: z.string().trim().max(1000).optional(),
  previewVideo: z.string().trim().max(1000).optional(),
  category: z.string().regex(/^[a-f\d]{24}$/i),
  instructor: z.string().regex(/^[a-f\d]{24}$/i),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  language: z.string().trim().min(2).max(60),
  duration: z.string().trim().min(2).max(100),
  price: z.number().min(0).optional(),
  salePrice: z.number().min(0).optional(),
  accessDuration: z.string().trim().max(100).optional(),
  lifetimeAccess: z.boolean().optional(),
  tags: z.array(z.string().trim().max(100)),
  targetAudience: z.array(z.string().trim().max(300)),
  prerequisites: z.array(z.string().trim().max(300)),
  visibility: z.enum(["public", "private", "unlisted"]),
  isArchived: z.boolean(),
  learningOutcomes: z.array(z.string().trim().max(300)),
  requirements: z.array(z.string().trim().max(300)),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
  isComingSoon: z.boolean(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = courseSchema.partial().parse(await req.json());
    const currentCourse = await Course.findById(params.id).select("slug isArchived isDeletionPending");
    if (!currentCourse) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    if (currentCourse.isDeletionPending) {
      return NextResponse.json({ error: "This course is being permanently deleted and cannot be changed." }, { status: 409 });
    }
    if (input.slug && input.slug !== currentCourse.slug) {
      const isIncluded = await Package.exists({ includedCourses: currentCourse.slug });
      if (isIncluded) {
        return NextResponse.json({ error: "This course is included in a package. Update that package before changing the course slug." }, { status: 409 });
      }
    }
    if (currentCourse.isArchived && input.isPublished === true && input.isArchived !== false) {
      return NextResponse.json({ error: "Restore the archived course before publishing it." }, { status: 409 });
    }
    if (input.category && !(await Category.exists({ _id: input.category }))) {
      return NextResponse.json({ error: "Select a valid category." }, { status: 400 });
    }
    if (input.instructor && !(await User.exists({ _id: input.instructor, role: "instructor" }))) {
      return NextResponse.json({ error: "Select a valid instructor." }, { status: 400 });
    }
    const update = { ...input };
    if (update.isArchived === true || (currentCourse.isArchived && update.isArchived !== false)) {
      update.isArchived = true;
      update.isPublished = false;
      update.visibility = "private";
    }
    const course = await Course.findByIdAndUpdate(params.id, update, { new: true, runValidators: true });
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    return NextResponse.json({ success: true, course });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid course." }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A course with that slug already exists." }, { status: 409 });
    }
    console.error("Update course error:", error);
    return NextResponse.json({ error: "Could not update course." }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  if (!/^[a-f\d]{24}$/i.test(params.id)) {
    return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
  }
  let permanentMode = false;
  try {
    await dbConnect();
    const requestBody = await req.text();
    let input: { mode?: string; titleConfirmation?: string } = {};
    if (requestBody) {
      try {
        input = JSON.parse(requestBody) as typeof input;
      } catch {
        return NextResponse.json({ error: "Invalid deletion confirmation." }, { status: 400 });
      }
    }
    if (requestBody && Object.keys(input).length > 0 && input.mode !== "permanent") {
      return NextResponse.json({ error: "Invalid deletion confirmation." }, { status: 400 });
    }
    if (input.mode === "permanent") {
      permanentMode = true;
      if (typeof input.titleConfirmation !== "string") {
        return NextResponse.json({ error: "Type the exact course title to confirm permanent deletion." }, { status: 400 });
      }
      const result = await permanentlyDeleteCourse(
        params.id,
        String(auth.user._id),
        input.titleConfirmation
      );
      revalidatePath("/", "layout");
      return NextResponse.json({
        success: true,
        message: "Course and course-specific learning data were permanently deleted. Financial history was preserved.",
        deletedAt: result.deletedAt,
        deletedLearningRecords: result.deletedLearningRecords,
        preservedHistoricalRecords: result.preservedHistoricalRecords,
        impactCounts: result.impactCounts,
        strategy: result.strategy,
      });
    }
    if (input.mode !== undefined) {
      return NextResponse.json({ error: "Unknown course deletion mode." }, { status: 400 });
    }

    const impact = await inspectCourseDeletion(params.id);
    if (!impact) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    if (impact.isDeletionPending) {
      return NextResponse.json({ error: "This course has a permanent deletion in progress. Resume it with explicit title confirmation." }, { status: 409 });
    }
    if (!impact.safeDeleteAllowed) {
      const reasons = impact.blockers.map((item) => `${item.count} ${item.label}`).join(", ");
      const { packageIds: _packageIds, lessonIds: _lessonIds, ...report } = impact;
      return NextResponse.json({
        error: `Safe delete is blocked by existing history: ${reasons}. Use the separately confirmed permanent deletion option to remove the course while preserving financial history.`,
        code: "COURSE_HAS_HISTORY",
        impact: report,
      }, { status: 409 });
    }

    const sameTitleCount = await Course.countDocuments({ title: impact.course.title });
    const packageRefs = [
      impact.course.slug,
      impact.course.id,
      ...(sameTitleCount === 1 ? [impact.course.title] : []),
    ];
    await Package.updateMany(
      { includedCourses: { $in: packageRefs } },
      { $pull: { includedCourses: { $in: packageRefs } } }
    );
    if (impact.lessonIds.length) {
      await Promise.all([
        Quiz.deleteMany({ lesson: { $in: impact.lessonIds } }),
        Assignment.deleteMany({ lesson: { $in: impact.lessonIds } }),
        VideoAsset.deleteMany({ lesson: { $in: impact.lessonIds } }),
        Lesson.deleteMany({ _id: { $in: impact.lessonIds } }),
      ]);
    }
    await Module.deleteMany({ course: params.id });
    const deleted = await Course.deleteOne({ _id: params.id });
    if (!deleted.deletedCount) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    revalidatePath("/", "layout");
    return NextResponse.json({
      success: true,
      message: "Course and its owned curriculum were deleted. No purchase, learning, or financial history was found.",
      packageReferencesRemoved: impact.counts.packageReferences,
    });
  } catch (error) {
    if (permanentMode) revalidatePath("/", "layout");
    if (error instanceof PermanentCourseDeletionError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("Delete course error:", error);
    return NextResponse.json({
      error: permanentMode
        ? "Permanent deletion could not complete. Course access remains disabled if staged cleanup had started; retry from the admin course listing."
        : "Could not safely delete course.",
    }, { status: 500 });
  }
}
