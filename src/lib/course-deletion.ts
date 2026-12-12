import type { ClientSession, Query } from "mongoose";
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
  Payment,
  Quiz,
  Review,
  StudentSubmission,
  VideoAsset,
  WalletTransaction,
} from "@/models";

const historyLabels: Record<string, string> = {
  courseOrders: "course orders",
  packageOrders: "orders for packages containing this course",
  enrollments: "student enrollments",
  lessonProgress: "lesson progress records",
  certificates: "certificates",
  payments: "payment records",
  commissions: "affiliate commissions",
  walletTransactions: "wallet transactions",
  reviews: "course reviews",
  assignmentSubmissions: "assignment submissions",
  notifications: "course notifications",
};

export async function inspectCourseDeletion(courseId: string, session?: ClientSession) {
  const withSession = <T extends Query<any, any>>(query: T): T => {
    if (session) query.session(session);
    return query;
  };
  const course = await withSession(
    Course.findById(courseId).select("_id title slug isDeletionPending deletionImpactSnapshot")
  ).lean();
  if (!course) return null;

  const sameTitleCount = withSession(Course.countDocuments({ title: course.title })).exec();
  const packageRefs = [
    course.slug,
    String(course._id),
    ...((await sameTitleCount) === 1 ? [course.title] : []),
  ];
  const [packages, modules, lessons, courseOrderDocs, enrollments] = await Promise.all([
    withSession(Package.find({ includedCourses: { $in: packageRefs } }).select("_id includedCourses")).lean(),
    withSession(Module.find({ course: courseId }).select("_id")).lean(),
    withSession(Lesson.find({ course: courseId }).select("_id")).lean(),
    withSession(Order.find({ course: courseId }).select("_id")).lean(),
    withSession(Enrollment.find({ course: courseId }).select("user")).lean(),
  ]);
  const packageIds = packages.map((item) => item._id);
  const packageOrderDocs = packageIds.length
    ? await withSession(Order.find({ package: { $in: packageIds } }).select("_id")).lean()
    : [];
  const lessonIds = lessons.map((item) => item._id);
  const assignmentDocs = lessonIds.length
    ? await withSession(Assignment.find({ lesson: { $in: lessonIds } }).select("_id")).lean()
    : [];
  const assignmentIds = assignmentDocs.map((item) => item._id);
  const orderIds = Array.from(new Map(
    [...courseOrderDocs, ...packageOrderDocs].map((item) => [String(item._id), item._id])
  ).values());
  const commissionQuery = orderIds.length
    ? { $or: [{ course: courseId }, { order: { $in: orderIds } }] }
    : { course: courseId };

  const [
    lessonProgress,
    certificates,
    payments,
    commissions,
    reviews,
    assignmentSubmissions,
    auditLogs,
    quizzes,
    notifications,
    videoAssets,
  ] = await Promise.all([
    withSession(LessonProgress.countDocuments({
      $or: [{ course: courseId }, ...(lessonIds.length ? [{ lesson: { $in: lessonIds } }] : [])],
    })),
    withSession(Certificate.countDocuments({ course: courseId })),
    orderIds.length ? withSession(Payment.countDocuments({ order: { $in: orderIds } })) : 0,
    withSession(Commission.find(commissionQuery).select("_id")).lean(),
    withSession(Review.countDocuments({ course: courseId })),
    assignmentIds.length ? withSession(StudentSubmission.countDocuments({ assignment: { $in: assignmentIds } })) : 0,
    withSession(AuditLog.countDocuments({ entityId: String(course._id) })),
    lessonIds.length ? withSession(Quiz.countDocuments({ lesson: { $in: lessonIds } })) : 0,
    withSession(Notification.countDocuments({
      $or: [{ "data.courseId": courseId }, { "data.course": courseId }],
    })),
    lessonIds.length ? withSession(VideoAsset.countDocuments({ lesson: { $in: lessonIds } })) : 0,
  ]);

  const commissionIds = commissions.map((item) => item._id);
  const walletTransactions = commissionIds.length
    ? await withSession(WalletTransaction.countDocuments({
      referenceModel: "Commission",
      referenceId: { $in: commissionIds },
    }))
    : 0;

  const currentCounts = {
    courseOrders: courseOrderDocs.length,
    packageOrders: packageOrderDocs.length,
    enrollments: enrollments.length,
    lessonProgress,
    certificates,
    payments,
    commissions: commissions.length,
    walletTransactions,
    reviews,
    assignmentSubmissions,
    notifications,
    packageReferences: packages.reduce(
      (total, pkg) => total + pkg.includedCourses.filter((reference) => packageRefs.includes(reference)).length,
      0
    ),
    modules: modules.length,
    lessons: lessons.length,
    quizzes,
    assignments: assignmentDocs.length,
    videoAssets,
    affectedStudents: new Set(enrollments.map((item) => String(item.user))).size,
    auditLogs,
  };
  const counts = course.isDeletionPending && course.deletionImpactSnapshot
    ? { ...currentCounts, ...course.deletionImpactSnapshot }
    : currentCounts;
  const blockers = Object.entries(historyLabels)
    .filter(([key]) => counts[key as keyof typeof counts] > 0)
    .map(([key, label]) => ({ key, label, count: counts[key as keyof typeof counts] }));

  return {
    course: { id: String(course._id), title: course.title, slug: course.slug },
    counts,
    blockers,
    safeDeleteAllowed: blockers.length === 0,
    isDeletionPending: Boolean(course.isDeletionPending),
    deletionImpactSnapshot: course.deletionImpactSnapshot,
    packageIds,
    lessonIds,
  };
}
