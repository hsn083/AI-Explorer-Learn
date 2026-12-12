import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Module, Lesson, LessonProgress, Quiz, Assignment } from "@/models";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const course = await Course.findOne({ _id: params.id, isDeletionPending: { $ne: true } }).lean();
  if (!course) return NextResponse.json({ error: "Course not found or unavailable." }, { status: 404 });
  const modules = await Module.find({ course: params.id }).sort({ order: 1 }).lean();
  const lessons = await Lesson.find({ course: params.id }).sort({ module: 1, order: 1 }).lean();
  return NextResponse.json({
    success: true,
    course,
    modules: modules.map((module: any) => ({ ...module, lessons: lessons.filter((lesson: any) => String(lesson.module) === String(module._id)) })),
  });
}

const moduleSchema = z.object({
  action: z.enum(["create", "update", "delete", "reorder"]),
  moduleId: z.string().optional(),
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().max(2000).optional(),
  order: z.number().int().min(0).optional(),
  isVisible: z.boolean().optional(),
  orderIds: z.array(z.string()).optional(),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = moduleSchema.parse(await req.json());
    if (!(await Course.exists({ _id: params.id, isDeletionPending: { $ne: true } }))) return NextResponse.json({ error: "Course not found or unavailable." }, { status: 404 });
    if (input.action === "reorder") {
      if (!input.orderIds?.length) return NextResponse.json({ error: "Module order is required." }, { status: 400 });
      await Promise.all(input.orderIds.map((id, index) => Module.updateOne({ _id: id, course: params.id }, { $set: { order: index } })));
      return NextResponse.json({ success: true });
    }
    if (input.action === "create") {
      if (!input.title) return NextResponse.json({ error: "Module title is required." }, { status: 400 });
      const count = await Module.countDocuments({ course: params.id });
      const createdModule = await Module.create({ course: params.id, title: input.title, description: input.description, order: input.order ?? count, isVisible: input.isVisible !== false });
      return NextResponse.json({ success: true, module: createdModule }, { status: 201 });
    }
    if (!input.moduleId) return NextResponse.json({ error: "Module ID is required." }, { status: 400 });
    const courseModule = await Module.findOne({ _id: input.moduleId, course: params.id });
    if (!courseModule) return NextResponse.json({ error: "Module not found." }, { status: 404 });
    if (input.action === "delete") {
      const lessons = await Lesson.find({ module: courseModule._id }).select("_id").lean();
      if (lessons.length) {
        const lessonIds = lessons.map((lesson: any) => lesson._id);
        if (await LessonProgress.exists({ lesson: { $in: lessonIds } })) {
          await Lesson.updateMany({ _id: { $in: lessonIds } }, { $set: { isPublished: false } });
            await Module.updateOne({ _id: courseModule._id }, { $set: { isVisible: false } });
          return NextResponse.json({ success: true, archived: true });
        }
        await Promise.all([
          Quiz.deleteMany({ lesson: { $in: lessonIds } }),
          Assignment.deleteMany({ lesson: { $in: lessonIds } }),
          Lesson.deleteMany({ _id: { $in: lessonIds } }),
        ]);
      }
      await Module.deleteOne({ _id: courseModule._id });
      await Module.updateMany({ course: params.id, order: { $gt: courseModule.order } }, { $inc: { order: -1 } });
      await Course.updateOne({ _id: params.id }, { $inc: { totalModules: -1 } });
      return NextResponse.json({ success: true });
    }
    if (input.title) courseModule.title = input.title;
    if (input.description !== undefined) courseModule.description = input.description;
    if (input.order !== undefined) courseModule.order = input.order;
    if (input.isVisible !== undefined) courseModule.isVisible = input.isVisible;
    await courseModule.save();
    await Course.updateOne({ _id: params.id }, { $set: { totalModules: await Module.countDocuments({ course: params.id }) } });
    return NextResponse.json({ success: true, module });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid module." }, { status: 400 });
    console.error("Curriculum module error:", error);
    return NextResponse.json({ error: "Could not update curriculum." }, { status: 500 });
  }
}
