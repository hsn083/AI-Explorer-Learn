import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Category, Course, User } from "@/models";

export const dynamic = "force-dynamic";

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
  tags: z.array(z.string().trim().max(100)).default([]),
  targetAudience: z.array(z.string().trim().max(300)).default([]),
  prerequisites: z.array(z.string().trim().max(300)).default([]),
  visibility: z.enum(["public", "private", "unlisted"]).optional(),
  learningOutcomes: z.array(z.string().trim().max(300)).default([]),
  requirements: z.array(z.string().trim().max(300)).default([]),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isComingSoon: z.boolean().default(false),
});

export async function GET() {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const [courses, categories, instructors] = await Promise.all([
    Course.find().sort({ createdAt: -1 }).populate("category", "name").populate("instructor", "name email").lean(),
    Category.find().select("name slug").sort({ name: 1 }).lean(),
    User.find({ role: "instructor" }).select("name email").sort({ name: 1 }).lean(),
  ]);
  return NextResponse.json({ success: true, courses, categories, instructors });
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = courseSchema.parse(await req.json());
    const [category, instructor] = await Promise.all([
      Category.exists({ _id: input.category }),
      User.exists({ _id: input.instructor, role: "instructor" }),
    ]);
    if (!category || !instructor) {
      return NextResponse.json({ error: "Select a valid category and instructor." }, { status: 400 });
    }
    const course = await Course.create(input);
    return NextResponse.json({ success: true, course }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid course." }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A course with that slug already exists." }, { status: 409 });
    }
    console.error("Create course error:", error);
    return NextResponse.json({ error: "Could not create course." }, { status: 500 });
  }
}
