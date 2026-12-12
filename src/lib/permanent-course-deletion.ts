import { randomUUID } from "crypto";
import mongoose, { type ClientSession } from "mongoose";
import {
  Assignment,
  AuditLog,
  Certificate,
  Commission,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Module,
  Notification,
  Order,
  Package,
  Quiz,
  Review,
  StudentSubmission,
  VideoAsset,
} from "@/models";
import { inspectCourseDeletion } from "@/lib/course-deletion";

const LEASE_DURATION_MS = 5 * 60 * 1000;

export class PermanentCourseDeletionError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string
  ) {
    super(message);
  }
}

function isTransactionUnsupported(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: number; codeName?: string; message?: string };
  return candidate.code === 20 ||
    /Transaction numbers are only allowed|transactions are not supported|does not support transactions/i.test(candidate.message || "");
}

function assertConfirmation(impact: NonNullable<Awaited<ReturnType<typeof inspectCourseDeletion>>>, title: string) {
  if (impact.course.title !== title) {
    throw new PermanentCourseDeletionError(
      "The typed course title does not match. No data was deleted.",
      400,
      "COURSE_TITLE_CONFIRMATION_MISMATCH"
    );
  }
}

function courseReferences(title: string, slug: string, id: string, titleIsUnique: boolean) {
  return titleIsUnique ? [id, slug, title] : [id, slug];
}

async function writeAuditRecord(
  course: { id: string; title: string; slug: string },
  counts: Record<string, number>,
  adminId: string,
  deletedAt: Date,
  session?: ClientSession
) {
  const existingQuery = AuditLog.findOne({
    action: "permanent_course_delete",
    entityType: "Course",
    entityId: course.id,
  });
  if (session) existingQuery.session(session);
  if (await existingQuery) return;

  const record = {
    user: adminId,
    action: "permanent_course_delete",
    entityType: "Course",
    entityId: course.id,
    oldValues: { title: course.title, slug: course.slug },
    newValues: { deletedAt, counts },
  };
  if (session) await AuditLog.create([record], { session });
  else await AuditLog.create(record);
}

async function applyCourseDeletion(
  course: { id: string; title: string; slug: string },
  counts: Record<string, number>,
  adminId: string,
  session?: ClientSession
) {
  const withSession = <T extends mongoose.Query<any, any>>(query: T): T => {
    if (session) query.session(session);
    return query;
  };
  const deletedAt = new Date();
  const titleIsUniqueQuery = Course.countDocuments({ _id: { $ne: course.id }, title: course.title });
  if (session) titleIsUniqueQuery.session(session);
  const refs = courseReferences(course.title, course.slug, course.id, (await titleIsUniqueQuery) === 0);
  const affectedPackagesQuery = Package.find({ includedCourses: { $in: refs } }).select("_id");
  if (session) affectedPackagesQuery.session(session);
  const affectedPackages = await affectedPackagesQuery.lean();
  const packageIds = affectedPackages.map((pkg) => pkg._id);

  const historicalSnapshot = {
    id: course.id,
    title: course.title,
    slug: course.slug,
    deletedAt,
    deletedBy: adminId,
  };
  if (packageIds.length) {
    await withSession(Order.updateMany(
      {
        package: { $in: packageIds },
        "deletedCourseSnapshots.id": { $ne: course.id },
      },
      { $push: { deletedCourseSnapshots: historicalSnapshot } },
      { timestamps: false }
    ));
  }
  const packages = withSession(Package.updateMany(
    { includedCourses: { $in: refs } },
    { $pull: { includedCourses: { $in: refs } } }
  ));
  await packages;

  await withSession(Order.updateMany(
    { course: course.id },
    {
      $set: { deletedCourseSnapshot: historicalSnapshot },
      $push: { deletedCourseSnapshots: historicalSnapshot },
      $unset: { course: 1 },
    },
    { timestamps: false }
  ));
  await withSession(Commission.updateMany(
    { course: course.id },
    {
      $set: { deletedCourseSnapshot: historicalSnapshot },
      $unset: { course: 1 },
    },
    { timestamps: false }
  ));

  const lessonDocs = await withSession(Lesson.find({ course: course.id }).select("_id")).lean();
  const lessonIds = lessonDocs.map((lesson) => lesson._id);
  const assignmentDocs = lessonIds.length
    ? await withSession(Assignment.find({ lesson: { $in: lessonIds } }).select("_id")).lean()
    : [];
  const assignmentIds = assignmentDocs.map((assignment) => assignment._id);

  await withSession(Enrollment.deleteMany({ course: course.id }));
  await withSession(LessonProgress.deleteMany({
    $or: [{ course: course.id }, ...(lessonIds.length ? [{ lesson: { $in: lessonIds } }] : [])],
  }));
  await withSession(Certificate.deleteMany({ course: course.id }));
  await withSession(Review.deleteMany({ course: course.id }));
  if (assignmentIds.length) {
    await withSession(StudentSubmission.deleteMany({ assignment: { $in: assignmentIds } }));
    await withSession(Quiz.deleteMany({ lesson: { $in: lessonIds } }));
    await withSession(Assignment.deleteMany({ _id: { $in: assignmentIds } }));
    await withSession(VideoAsset.deleteMany({ lesson: { $in: lessonIds } }));
    await withSession(Lesson.deleteMany({ _id: { $in: lessonIds } }));
  } else if (lessonIds.length) {
    await withSession(Quiz.deleteMany({ lesson: { $in: lessonIds } }));
    await withSession(VideoAsset.deleteMany({ lesson: { $in: lessonIds } }));
    await withSession(Lesson.deleteMany({ _id: { $in: lessonIds } }));
  }
  await withSession(Module.deleteMany({ course: course.id }));
  await withSession(Notification.deleteMany({
    $or: [{ "data.courseId": course.id }, { "data.course": course.id }],
  }));

  await writeAuditRecord(course, counts, adminId, deletedAt, session);

  const deletion = withSession(Course.deleteOne({ _id: course.id }));
  const result = await deletion;
  if (!result.deletedCount) {
    throw new PermanentCourseDeletionError("Course deletion did not complete.", 409, "COURSE_DELETE_CONFLICT");
  }

  return {
    deletedAt,
    deletedLearningRecords: {
      courses: 1,
      enrollments: counts.enrollments,
      lessonProgress: counts.lessonProgress,
      certificates: counts.certificates,
      reviews: counts.reviews,
      assignmentSubmissions: counts.assignmentSubmissions,
      notifications: counts.notifications,
      modules: counts.modules,
      lessons: counts.lessons,
      quizzes: counts.quizzes,
      assignments: counts.assignments,
      videoAssets: counts.videoAssets,
      packageReferencesRemoved: counts.packageReferences,
    },
    preservedHistoricalRecords: {
      courseOrders: counts.courseOrders,
      packageOrders: counts.packageOrders,
      payments: counts.payments,
      commissions: counts.commissions,
      walletTransactions: counts.walletTransactions,
      auditLogs: counts.auditLogs,
    },
    impactCounts: counts,
  };
}

async function deleteWithStagedRecovery(
  courseId: string,
  adminId: string,
  titleConfirmation: string
) {
  const currentImpact = await inspectCourseDeletion(courseId);
  if (!currentImpact) {
    throw new PermanentCourseDeletionError("Course not found.", 404, "COURSE_NOT_FOUND");
  }
  assertConfirmation(currentImpact, titleConfirmation);

  const leaseId = randomUUID();
  const now = new Date();
  const existingCourse = await Course.findById(courseId)
    .select("isDeletionPending deletionImpactSnapshot")
    .lean();
  if (!existingCourse) {
    throw new PermanentCourseDeletionError("Course not found.", 404, "COURSE_NOT_FOUND");
  }

  const leaseFields = {
    deletionLeaseId: leaseId,
    deletionLeaseExpiresAt: new Date(now.getTime() + LEASE_DURATION_MS),
  };
  const claimed = existingCourse.isDeletionPending
    ? await Course.findOneAndUpdate(
      {
        _id: courseId,
        isDeletionPending: true,
        $or: [
          { deletionLeaseExpiresAt: { $lte: now } },
          { deletionLeaseExpiresAt: { $exists: false } },
          { deletionLeaseExpiresAt: null },
        ],
      },
      { $set: leaseFields },
      { new: true }
    )
    : await Course.findOneAndUpdate(
      { _id: courseId, isDeletionPending: { $ne: true } },
      {
        $set: {
          isDeletionPending: true,
          deletionRequestedBy: adminId,
          deletionRequestedAt: now,
          deletionImpactSnapshot: currentImpact.counts,
          ...leaseFields,
        },
      },
      { new: true }
    );

  if (!claimed) {
    throw new PermanentCourseDeletionError(
      "A permanent deletion is already in progress. Try again after the recovery lease expires.",
      409,
      "COURSE_DELETE_IN_PROGRESS"
    );
  }

  const historicalCounts = (existingCourse.deletionImpactSnapshot || currentImpact.counts) as Record<string, number>;
  try {
    return await applyCourseDeletion(
      currentImpact.course,
      historicalCounts,
      adminId
    );
  } catch (error) {
    try {
      await Course.updateOne(
        { _id: courseId, isDeletionPending: true, deletionLeaseId: leaseId },
        { $unset: { deletionLeaseId: 1, deletionLeaseExpiresAt: 1 } }
      );
    } catch (leaseError) {
      console.error("Could not release the permanent course deletion lease:", leaseError);
    }
    throw error;
  }
}

export async function permanentlyDeleteCourse(
  courseId: string,
  adminId: string,
  titleConfirmation: string
) {
  const session = await mongoose.startSession();
  try {
    let result: Awaited<ReturnType<typeof applyCourseDeletion>> | undefined;
    try {
      await session.withTransaction(async () => {
        const impact = await inspectCourseDeletion(courseId, session);
        if (!impact) {
          throw new PermanentCourseDeletionError("Course not found.", 404, "COURSE_NOT_FOUND");
        }
        assertConfirmation(impact, titleConfirmation);
        if (impact.isDeletionPending) {
          throw new PermanentCourseDeletionError(
            "A staged permanent deletion is already in progress. Retry it through the admin course page.",
            409,
            "COURSE_DELETE_IN_PROGRESS"
          );
        }
        result = await applyCourseDeletion(impact.course, impact.counts, adminId, session);
      });
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error;
      result = undefined;
    }
    if (result) return { ...result, strategy: "transaction" as const };
  } finally {
    await session.endSession();
  }

  const stagedResult = await deleteWithStagedRecovery(courseId, adminId, titleConfirmation);
  return { ...stagedResult, strategy: "staged-recovery" as const };
}
