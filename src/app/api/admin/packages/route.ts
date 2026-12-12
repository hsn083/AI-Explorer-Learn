import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Package } from "@/models";

export const dynamic = "force-dynamic";

const packageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(10).max(20000),
  shortDescription: z.string().trim().min(5).max(300),
  image: z.string().trim().min(1).max(1000),
  price: z.number().min(0),
  discountedPrice: z.number().min(0).optional(),
  currency: z.string().trim().min(3).max(5).default("PKR"),
  includedCourses: z.array(z.string().trim()).default([]),
  features: z.array(z.string().trim().max(200)).default([]),
  accessDuration: z.string().trim().min(2).max(100).default("Lifetime"),
  affiliateEligible: z.boolean().default(false),
  affiliateCommissionRate: z.number().min(0).max(100).optional(),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
}).superRefine((value, context) => {
  if (value.discountedPrice !== undefined && value.discountedPrice > value.price) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["discountedPrice"], message: "Discounted price cannot exceed the package price." });
  }
});

async function validateCourseRefs(refs: string[]) {
  if (!refs.length) return true;
  const ids = refs.filter((ref) => /^[a-f\d]{24}$/i.test(ref));
  const slugs = refs.filter((ref) => !/^[a-f\d]{24}$/i.test(ref));
  const count = await Course.countDocuments({
    isDeletionPending: { $ne: true },
    $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }],
  });
  return count === new Set(refs).size;
}

export async function GET() {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const [packages, courses] = await Promise.all([
    Package.find().sort({ createdAt: -1 }).lean(),
    Course.find({ isDeletionPending: { $ne: true } }).select("title slug isPublished isArchived").sort({ title: 1 }).lean(),
  ]);
  return NextResponse.json({ success: true, packages, courses });
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = packageSchema.parse(await req.json());
    if (!(await validateCourseRefs(input.includedCourses))) {
      return NextResponse.json({ error: "One or more included courses do not exist." }, { status: 400 });
    }
    const pkg = await Package.create(input);
    return NextResponse.json({ success: true, package: pkg }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid package." }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A package with that slug already exists." }, { status: 409 });
    }
    console.error("Create package error:", error);
    return NextResponse.json({ error: "Could not create package." }, { status: 500 });
  }
}
