import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Enrollment } from "@/models";

export const dynamic = "force-dynamic";

/** Courses the logged-in student can access. */
export async function GET() {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const enrollments = await Enrollment.find({ user: auth.user._id, status: { $in: ["active", "completed"] } })
    .populate({ path: "course", match: { isDeletionPending: { $ne: true } }, select: "title slug thumbnail level totalLessons category", populate: { path: "category", select: "name" } })
    .lean();
  const response = NextResponse.json({ success: true, enrollments: enrollments.filter((item) => item.course) });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}
