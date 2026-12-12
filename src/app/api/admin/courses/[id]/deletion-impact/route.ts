import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { inspectCourseDeletion } from "@/lib/course-deletion";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  if (!/^[a-f\d]{24}$/i.test(params.id)) {
    return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
  }

  try {
    await dbConnect();
    const impact = await inspectCourseDeletion(params.id);
    if (!impact) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    const { packageIds: _packageIds, lessonIds: _lessonIds, ...report } = impact;
    return NextResponse.json({ success: true, impact: report }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Course deletion impact error:", error);
    return NextResponse.json({ error: "Could not inspect course history." }, { status: 500 });
  }
}
