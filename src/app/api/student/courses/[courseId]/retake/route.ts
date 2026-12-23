import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Enrollment, Lesson, LessonProgress } from "@/models";

export async function POST(_req: Request, { params }: { params: { courseId: string } }) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;

  try {
    await dbConnect();
    if (!/^[a-f\d]{24}$/i.test(params.courseId)) {
      return NextResponse.json({ error: "Invalid course." }, { status: 400 });
    }
    if (!await Course.exists({ _id: params.courseId, isDeletionPending: { $ne: true } })) {
      return NextResponse.json({ error: "Course is not available." }, { status: 404 });
    }

    const enrollment = await Enrollment.findOne({
      user: auth.user._id,
      course: params.courseId,
      status: "completed",
    }).select("_id accessEndDate");
    if (!enrollment) {
      return NextResponse.json({ error: "Only completed courses can be retaken." }, { status: 409 });
    }
    if (enrollment.accessEndDate && enrollment.accessEndDate < new Date()) {
      return NextResponse.json({ error: "Your course access has expired." }, { status: 403 });
    }

    const totalLessons = await Lesson.countDocuments({
      course: params.courseId,
      isPublished: true,
      isRequired: true,
    });
    await LessonProgress.deleteMany({ user: auth.user._id, course: params.courseId });
    const updatedEnrollment = await Enrollment.findOneAndUpdate(
      { _id: enrollment._id, status: "completed" },
      {
        $set: {
          status: "active",
          progressPercent: 0,
          lessonsCompleted: 0,
          totalLessons,
        },
        $unset: { completedAt: 1 },
      },
      { new: true, runValidators: true }
    );
    if (!updatedEnrollment) {
      return NextResponse.json({ error: "This course is no longer available to retake." }, { status: 409 });
    }

    return NextResponse.json({ success: true, message: "Course progress reset." });
  } catch (error) {
    console.error("Retake course error:", error);
    return NextResponse.json({ error: "Could not retake this course." }, { status: 500 });
  }
}
