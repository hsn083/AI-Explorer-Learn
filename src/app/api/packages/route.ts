import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { Course, Package } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbConnect();
    const packages = await Package.find({ isPublished: true }).sort({ createdAt: -1 }).lean();
    const courseRefs = Array.from(new Set(packages.flatMap((pkg) => pkg.includedCourses || [])));
    const ids = courseRefs.filter((ref) => /^[a-f\d]{24}$/i.test(ref));
    const slugs = courseRefs.filter((ref) => !/^[a-f\d]{24}$/i.test(ref));
    const courses = await Course.find({
      isPublished: true,
      isArchived: { $ne: true },
      isDeletionPending: { $ne: true },
      $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }],
    }).select("title slug thumbnail price").lean();
    const response = NextResponse.json({ success: true, packages, courses });
    response.headers.set("Cache-Control", "public, no-store, max-age=0");
    return response;
  } catch (error) {
    console.error("Packages error:", error);
    return NextResponse.json({ error: "Could not load packages." }, { status: 500 });
  }
}
