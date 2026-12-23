import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { Course } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbConnect();
    const courses = await Course.find({
      $or: [{ isPublished: true }, { isComingSoon: true }],
      isArchived: { $ne: true },
      isDeletionPending: { $ne: true },
    })
      .sort({ createdAt: -1 })
      .select("slug title thumbnail level totalLessons averageRating category instructor isComingSoon")
      .populate("category", "name slug")
      .populate("instructor", "name")
      .lean();
    const response = NextResponse.json({ success: true, courses });
    response.headers.set("Cache-Control", "public, no-store, max-age=0");
    return response;
  } catch (error) {
    console.error("Courses error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
