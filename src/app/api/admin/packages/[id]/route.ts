import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Enrollment, Order, Package } from "@/models";

const packageSchemaBase = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(10).max(20000),
  shortDescription: z.string().trim().min(5).max(300),
  image: z.string().trim().min(1).max(1000),
  price: z.number().min(0),
  discountedPrice: z.number().min(0).optional(),
  currency: z.string().trim().min(3).max(5),
  includedCourses: z.array(z.string().trim()),
  features: z.array(z.string().trim().max(200)),
  accessDuration: z.string().trim().min(2).max(100),
  affiliateEligible: z.boolean(),
  affiliateCommissionRate: z.number().min(0).max(100).optional(),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
});

const packageSchema = packageSchemaBase.superRefine((value, context) => {
  if (value.discountedPrice !== undefined && value.discountedPrice > value.price) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["discountedPrice"], message: "Discounted price cannot exceed the package price." });
  }
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = packageSchemaBase.partial().superRefine((value, context) => {
      if (value.price !== undefined && value.discountedPrice !== undefined && value.discountedPrice > value.price) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["discountedPrice"], message: "Discounted price cannot exceed the package price." });
      }
    }).parse(await req.json());
    if (input.includedCourses) {
      const ids = input.includedCourses.filter((ref) => /^[a-f\d]{24}$/i.test(ref));
      const slugs = input.includedCourses.filter((ref) => !/^[a-f\d]{24}$/i.test(ref));
      const count = await Course.countDocuments({ $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }] });
      if (count !== new Set(input.includedCourses).size) {
        return NextResponse.json({ error: "One or more included courses do not exist." }, { status: 400 });
      }
    }
    const pkg = await Package.findByIdAndUpdate(params.id, input, { new: true, runValidators: true });
    if (!pkg) return NextResponse.json({ error: "Package not found." }, { status: 404 });
    return NextResponse.json({ success: true, package: pkg });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid package." }, { status: 400 });
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A package with that slug already exists." }, { status: 409 });
    }
    console.error("Update package error:", error);
    return NextResponse.json({ error: "Could not update package." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const [hasOrders, hasEnrollments] = await Promise.all([
    Order.exists({ package: params.id }),
    Enrollment.exists({ package: params.id }),
  ]);
  if (hasOrders || hasEnrollments) {
    return NextResponse.json({ error: "This package has purchase history. Unpublish it instead of deleting it." }, { status: 409 });
  }
  const pkg = await Package.findByIdAndDelete(params.id);
  if (!pkg) return NextResponse.json({ error: "Package not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
