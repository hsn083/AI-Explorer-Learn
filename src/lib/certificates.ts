import { randomBytes } from "crypto";
import { Certificate, Course, Enrollment } from "@/models";

function applicationOrigin() {
  const candidate = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    return new URL(candidate).origin;
  } catch {
    return "http://localhost:3000";
  }
}

export async function ensureCourseCertificate(input: {
  userId: string;
  userName: string;
  courseId: string;
  enrollmentId: string;
}) {
  const existing = await Certificate.findOne({ user: input.userId, course: input.courseId }).lean();
  if (existing) return existing;

  let enrollment = await Enrollment.findById(input.enrollmentId).select("certificateId completedAt").lean();
  if (!enrollment) throw new Error("Enrollment not found while issuing course certificate.");
  if (!enrollment.certificateId) {
    const generatedId = `AE-${randomBytes(9).toString("hex").toUpperCase()}`;
    const assigned = await Enrollment.findOneAndUpdate(
      {
        _id: input.enrollmentId,
        $or: [{ certificateId: { $exists: false } }, { certificateId: null }, { certificateId: "" }],
      },
      { $set: { certificateId: generatedId } },
      { new: true }
    ).select("certificateId completedAt").lean();
    enrollment = assigned || await Enrollment.findById(input.enrollmentId).select("certificateId completedAt").lean();
  }
  if (!enrollment?.certificateId) throw new Error("Could not assign a certificate ID to the enrollment.");

  const course = await Course.findById(input.courseId)
    .populate<{ instructor: { name: string } | null }>("instructor", "name")
    .lean();
  if (!course) throw new Error("Course not found while issuing course certificate.");
  const origin = applicationOrigin();
  const certificateId = enrollment.certificateId;
  try {
    return await Certificate.findOneAndUpdate(
      { certificateId },
      {
        $setOnInsert: {
          user: input.userId,
          course: input.courseId,
          certificateId,
          certificateUrl: `/api/student/certificates/${encodeURIComponent(certificateId)}/download`,
          studentName: input.userName,
          courseName: course.title,
          instructorName: course.instructor?.name || "AI Explorer",
          completionDate: enrollment.completedAt || new Date(),
          isRevoked: false,
          verificationUrl: `${origin}/verify-certificate/${encodeURIComponent(certificateId)}`,
        },
      },
      { upsert: true, new: true, runValidators: true }
    ).lean();
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      const existingAfterRace = await Certificate.findOne({ user: input.userId, course: input.courseId }).lean();
      if (existingAfterRace) return existingAfterRace;
    }
    throw error;
  }
}
