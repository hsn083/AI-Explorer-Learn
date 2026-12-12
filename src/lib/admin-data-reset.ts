import "server-only";

import { randomUUID } from "crypto";
import { unlink } from "fs/promises";
import mongoose, { Types, type ClientSession } from "mongoose";
import { revalidatePath } from "next/cache";
import {
  Affiliate,
  AuditLog,
  Certificate,
  Commission,
  Course,
  Enrollment,
  LessonProgress,
  Notification,
  Order,
  Package,
  Payment,
  Referral,
  Review,
  Settings,
  StudentSubmission,
  User,
  Wallet,
  WalletTransaction,
  WithdrawalRequest,
} from "@/models";
import { deleteCloudinaryImage } from "@/lib/cloudinary";
import { getPaymentProofPath } from "@/lib/payment-proof";
import { RESET_DATA_CATEGORY_LABELS, type ResetDataCategory } from "@/lib/reset-data-categories";

const RESET_LOCK_KEY = "adminOperationalDataResetLock";
const RESET_LOCK_DURATION_MS = 2 * 60 * 60 * 1000;
const COURSE_ORDER_FILTER = {
  $or: [
    { itemType: "COURSE" },
    { itemType: { $exists: false }, course: { $exists: true }, package: { $exists: false } },
  ],
};
const PACKAGE_ORDER_FILTER = {
  $or: [
    { itemType: "PACKAGE" },
    { itemType: { $exists: false }, package: { $exists: true }, course: { $exists: false } },
  ],
};
const PENDING_COMMISSION_STATUSES = ["pending", "PENDING_APPROVAL"];
const APPROVED_COMMISSION_STATUSES = ["approved", "available", "APPROVED", "WITHDRAWAL_REQUESTED"];
const PAID_COMMISSION_STATUSES = ["paid", "PAID"];
const ACTIVE_COMMISSION_STATUSES = [
  ...PENDING_COMMISSION_STATUSES,
  ...APPROVED_COMMISSION_STATUSES,
  ...PAID_COMMISSION_STATUSES,
];

export class ResetDataError extends Error {
  constructor(
    message: string,
    readonly status: number = 500,
    readonly completedMediaCount: number = 0
  ) {
    super(message);
  }
}

interface PaymentRecord {
  _id: Types.ObjectId;
  order: Types.ObjectId;
  proofPublicId?: string;
  proofFileName?: string;
  proofUrl?: string;
}

interface MediaCandidate {
  key: string;
  kind: "cloudinary" | "local";
  type?: "upload" | "authenticated";
  publicId?: string;
  fileName?: string;
  sourceUrls: Set<string>;
}

interface PreparedReset {
  categories: ResetDataCategory[];
  studentIds: Types.ObjectId[];
  paymentIdsByCategory: Partial<Record<"paymentRecords" | "paymentVerificationSubmissions", Types.ObjectId[]>>;
  paymentProofAssets: MediaCandidate[];
  profileAssets: MediaCandidate[];
  paymentProofReferences: {
    orderIds: Types.ObjectId[];
    publicIds: string[];
    fileNames: string[];
    urls: string[];
  };
  sharedAssetsPreserved: number;
}

type ResetCounts = Record<string, number>;

function isDuplicateKeyError(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === 11000);
}

function isTransactionUnavailable(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? error.code : undefined;
  const codeName = "codeName" in error ? error.codeName : undefined;
  const message = error instanceof Error ? error.message : "";
  return (
    code === 20 ||
    codeName === "IllegalOperation" ||
    /transaction numbers are only allowed|replica set|mongos/i.test(message)
  );
}

async function acquireResetLock(token: string) {
  const now = new Date();
  try {
    const lock = await Settings.findOneAndUpdate(
      {
        key: RESET_LOCK_KEY,
        $or: [
          { "value.expiresAt": { $lte: now } },
          { "value.token": { $exists: false } },
        ],
      },
      {
        $set: {
          value: { token, expiresAt: new Date(now.getTime() + RESET_LOCK_DURATION_MS) },
          type: "object",
          category: "security",
          description: "Temporary lock for an admin operational data reset.",
          isPublic: false,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
    return lock?.value?.token === token;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}

async function releaseResetLock(token: string) {
  await Settings.deleteOne({ key: RESET_LOCK_KEY, "value.token": token });
}

function cloudinaryPublicIdFromUrl(value: string, folder: "payment-proofs" | "profiles") {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.hostname !== "cloudinary.com" && !url.hostname.endsWith(".cloudinary.com")) return null;
  const marker = `/ai-explorer/${folder}/`;
  const markerIndex = url.pathname.indexOf(marker);
  if (markerIndex < 0) return null;
  const fileName = url.pathname.slice(markerIndex + marker.length);
  if (!/^[a-zA-Z0-9_-]+(?:\.(jpg|jpeg|png|webp))?$/i.test(fileName)) return null;
  return `ai-explorer/${folder}/${fileName.replace(/\.(jpg|jpeg|png|webp)$/i, "")}`;
}

function createCloudinaryCandidate(publicId: string, type: "upload" | "authenticated"): MediaCandidate {
  return {
    key: `${type}:${publicId}`,
    kind: "cloudinary",
    type,
    publicId,
    sourceUrls: new Set<string>(),
  };
}

function createLocalCandidate(fileName: string): MediaCandidate {
  return {
    key: `local:${fileName}`,
    kind: "local",
    fileName,
    sourceUrls: new Set<string>(),
  };
}

function paymentPublicId(payment: PaymentRecord) {
  if (payment.proofPublicId) {
    if (!/^ai-explorer\/payment-proofs\/[a-zA-Z0-9_-]+$/.test(payment.proofPublicId)) {
      throw new ResetDataError("A payment proof reference could not be verified; no database records were reset.", 409);
    }
    return payment.proofPublicId;
  }
  if (!payment.proofUrl) return null;
  const publicId = cloudinaryPublicIdFromUrl(payment.proofUrl, "payment-proofs");
  if (!publicId) {
    throw new ResetDataError("A payment proof reference could not be verified; no database records were reset.", 409);
  }
  return publicId;
}

function studentProfilePublicId(profileImage: unknown, userId: string) {
  if (typeof profileImage !== "string") return null;
  const publicId = cloudinaryPublicIdFromUrl(profileImage, "profiles");
  return publicId?.startsWith(`ai-explorer/profiles/${userId}-`) ? publicId : null;
}

function mediaKeysForPayment(payment: PaymentRecord) {
  const keys = new Set<string>();
  try {
    const publicId = paymentPublicId(payment);
    if (publicId) keys.add(`authenticated:${publicId}`);
  } catch {
    return keys;
  }
  if (payment.proofFileName) keys.add(`local:${payment.proofFileName}`);
  return keys;
}

async function prepareReset(categories: ResetDataCategory[]): Promise<PreparedReset> {
  const studentOwnedCategories: ResetDataCategory[] = [
    "studentAccounts",
    "studentEnrollments",
    "learningProgress",
    "assignmentSubmissions",
    "studentCertificates",
    "studentNotifications",
    "walletBalances",
    "walletTransactions",
    "withdrawalRequests",
  ];
  const studentIds = categories.some((category) => studentOwnedCategories.includes(category))
    ? await User.distinct("_id", { role: "student" }).exec()
    : [];
  const paymentIdsByCategory: PreparedReset["paymentIdsByCategory"] = {};
  const selectedPaymentIds: Types.ObjectId[] = [];
  const selectedPayments: PaymentRecord[] = [];
  const statusesByCategory = {
    paymentRecords: ["approved", "refunded"],
    paymentVerificationSubmissions: ["pending", "rejected"],
  } as const;

  for (const category of ["paymentRecords", "paymentVerificationSubmissions"] as const) {
    if (!categories.includes(category)) continue;
    const payments = await Payment.find({ status: { $in: statusesByCategory[category] } })
      .select("_id order proofPublicId proofFileName proofUrl")
      .lean<PaymentRecord[]>();
    paymentIdsByCategory[category] = payments.map((payment) => payment._id);
    selectedPaymentIds.push(...payments.map((payment) => payment._id));
    selectedPayments.push(...payments);
  }

  const paymentCandidates = new Map<string, MediaCandidate>();
  for (const payment of selectedPayments) {
    const publicId = paymentPublicId(payment);
    if (publicId) {
      const key = `authenticated:${publicId}`;
      const candidate = paymentCandidates.get(key) || createCloudinaryCandidate(publicId, "authenticated");
      if (payment.proofUrl) candidate.sourceUrls.add(payment.proofUrl);
      paymentCandidates.set(key, candidate);
    }
    if (payment.proofFileName) {
      try {
        getPaymentProofPath(payment.proofFileName);
      } catch {
        throw new ResetDataError("A payment proof reference could not be verified; no database records were reset.", 409);
      }
      const key = `local:${payment.proofFileName}`;
      paymentCandidates.set(key, paymentCandidates.get(key) || createLocalCandidate(payment.proofFileName));
    }
  }

  const profileCandidates = new Map<string, MediaCandidate>();
  if (categories.includes("studentAccounts")) {
    const students = await User.find({ _id: { $in: studentIds } }).select("_id profileImage").lean();
    for (const student of students) {
      const publicId = studentProfilePublicId(student.profileImage, String(student._id));
      if (!publicId) continue;
      const key = `upload:${publicId}`;
      profileCandidates.set(key, profileCandidates.get(key) || createCloudinaryCandidate(publicId, "upload"));
    }
  }

  const paymentPublicIds = Array.from(paymentCandidates.values())
    .filter((candidate) => candidate.kind === "cloudinary")
    .map((candidate) => candidate.publicId as string);
  const paymentFileNames = Array.from(paymentCandidates.values())
    .filter((candidate) => candidate.kind === "local")
    .map((candidate) => candidate.fileName as string);
  const paymentUrls = Array.from(new Set(Array.from(paymentCandidates.values()).flatMap((candidate) => Array.from(candidate.sourceUrls))));
  const sharedPaymentKeys = new Set<string>();
  if (selectedPaymentIds.length && (paymentPublicIds.length || paymentFileNames.length || paymentUrls.length)) {
    const referenceConditions: Record<string, unknown>[] = [];
    if (paymentPublicIds.length) referenceConditions.push({ proofPublicId: { $in: paymentPublicIds } });
    if (paymentFileNames.length) referenceConditions.push({ proofFileName: { $in: paymentFileNames } });
    if (paymentUrls.length) referenceConditions.push({ proofUrl: { $in: paymentUrls } });
    const otherPayments = await Payment.find({
      _id: { $nin: selectedPaymentIds },
      $or: referenceConditions,
    }).select("proofPublicId proofFileName proofUrl").lean<PaymentRecord[]>();
    for (const payment of otherPayments) {
      for (const key of Array.from(mediaKeysForPayment(payment))) sharedPaymentKeys.add(key);
    }

    const orderReferenceConditions: Record<string, unknown>[] = [];
    if (paymentPublicIds.length) {
      orderReferenceConditions.push(
        { paymentProofPublicId: { $in: paymentPublicIds } },
        { paymentProof: { $in: paymentPublicIds } }
      );
    }
    if (paymentFileNames.length) orderReferenceConditions.push({ paymentProof: { $in: paymentFileNames } });
    if (paymentUrls.length) {
      orderReferenceConditions.push(
        { paymentProof: { $in: paymentUrls } },
        { paymentProofUrl: { $in: paymentUrls } }
      );
    }
    const selectedOrderIds = Array.from(new Set(selectedPayments.map((payment) => String(payment.order))));
    const otherOrders = await Order.find({
      _id: { $nin: selectedOrderIds },
      $or: orderReferenceConditions,
    }).select("paymentProof paymentProofPublicId paymentProofUrl").lean();
    for (const order of otherOrders) {
      for (const candidate of Array.from(paymentCandidates.values())) {
        if (
          (candidate.publicId && (
            order.paymentProofPublicId === candidate.publicId ||
            order.paymentProof === candidate.publicId
          )) ||
          (candidate.fileName && order.paymentProof === candidate.fileName) ||
          (order.paymentProofUrl && candidate.sourceUrls.has(order.paymentProofUrl)) ||
          (typeof order.paymentProof === "string" && candidate.sourceUrls.has(order.paymentProof))
        ) {
          sharedPaymentKeys.add(candidate.key);
        }
      }
    }
  }

  const profilePublicIds = Array.from(profileCandidates.values()).map((candidate) => candidate.publicId as string);
  const sharedProfileKeys = new Set<string>();
  if (profilePublicIds.length) {
    const otherUsers = await User.find({ _id: { $nin: studentIds }, profileImage: { $type: "string" } })
      .select("_id profileImage")
      .lean();
    for (const user of otherUsers) {
      const publicId = cloudinaryPublicIdFromUrl(String(user.profileImage), "profiles");
      if (publicId && profilePublicIds.includes(publicId)) sharedProfileKeys.add(`upload:${publicId}`);
    }
  }

  const safePaymentCandidates = Array.from(paymentCandidates.values())
    .filter((candidate) => !sharedPaymentKeys.has(candidate.key));
  const safeProfileCandidates = Array.from(profileCandidates.values())
    .filter((candidate) => !sharedProfileKeys.has(candidate.key));
  const safePaymentReferences = {
    orderIds: Array.from(new Set(
      selectedPayments
        .filter((payment) =>
          Array.from(mediaKeysForPayment(payment)).some((key) =>
            safePaymentCandidates.some((candidate) => candidate.key === key)
          )
        )
        .map((payment) => String(payment.order))
    )),
    publicIds: safePaymentCandidates.flatMap((candidate) => candidate.publicId ? [candidate.publicId] : []),
    fileNames: safePaymentCandidates.flatMap((candidate) => candidate.fileName ? [candidate.fileName] : []),
    urls: safePaymentCandidates.flatMap((candidate) => Array.from(candidate.sourceUrls)),
  };
  return {
    categories,
    studentIds,
    paymentIdsByCategory,
    paymentProofAssets: safePaymentCandidates,
    profileAssets: safeProfileCandidates,
    paymentProofReferences: {
      orderIds: safePaymentReferences.orderIds.map((id) => new Types.ObjectId(id)),
      publicIds: Array.from(new Set(safePaymentReferences.publicIds)),
      fileNames: Array.from(new Set(safePaymentReferences.fileNames)),
      urls: Array.from(new Set(safePaymentReferences.urls)),
    },
    sharedAssetsPreserved: sharedPaymentKeys.size + sharedProfileKeys.size,
  };
}

async function cleanExternalAssets(prepared: PreparedReset) {
  const assets = [...prepared.paymentProofAssets, ...prepared.profileAssets];
  const removeAsset = async (asset: MediaCandidate) => {
    if (asset.kind === "cloudinary") {
      if (!asset.type || !asset.publicId) throw new Error("Cloudinary asset reference is incomplete.");
      await deleteCloudinaryImage(asset.publicId, asset.type);
      return;
    }
    if (!asset.fileName) throw new Error("Local payment proof reference is incomplete.");
    try {
      await unlink(getPaymentProofPath(asset.fileName));
    } catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== "ENOENT") throw error;
    }
  };
  const results: PromiseSettledResult<void>[] = [];
  for (let index = 0; index < assets.length; index += 10) {
    results.push(...await Promise.allSettled(assets.slice(index, index + 10).map(removeAsset)));
  }
  const failed = results.filter((result) => result.status === "rejected");
  if (failed.length) {
    throw new ResetDataError(
      "Some selected payment or profile images could not be removed. Database records were not reset; please retry or contact support.",
      502,
      results.length - failed.length
    );
  }
  return assets.length;
}

async function resetDerivedStatistics(session?: ClientSession) {
  const enrollmentAggregate = Enrollment.aggregate([
    { $match: { status: { $in: ["active", "completed"] } } },
    { $group: { _id: "$course", total: { $sum: 1 } } },
  ]);
  const reviewAggregate = Review.aggregate([
    { $group: { _id: "$course", total: { $sum: 1 }, average: { $avg: "$rating" } } },
  ]);
  const packageOrderAggregate = Order.aggregate([
    {
      $match: {
        status: { $in: ["approved", "paid"] },
        package: { $exists: true },
        $or: [
          { itemType: "PACKAGE" },
          { itemType: { $exists: false }, course: { $exists: false } },
        ],
      },
    },
    { $group: { _id: "$package", total: { $sum: 1 } } },
  ]);
  const affiliateDocumentsQuery = Affiliate.find({}).select("_id user").lean();
  if (session) {
    enrollmentAggregate.session(session);
    reviewAggregate.session(session);
    packageOrderAggregate.session(session);
    affiliateDocumentsQuery.session(session);
  }
  const [enrollmentStats, reviewStats, packageStats, affiliateDocuments] = await Promise.all([
    enrollmentAggregate.exec(),
    reviewAggregate.exec(),
    packageOrderAggregate.exec(),
    affiliateDocumentsQuery,
  ]);

  const affiliateUserIds = affiliateDocuments.map((affiliate) => affiliate.user);
  const referralAggregate = Referral.aggregate([
    { $match: { referrer: { $in: affiliateUserIds } } },
    {
      $group: {
        _id: "$referrer",
        totalReferrals: { $sum: 1 },
        totalSales: { $sum: { $cond: [{ $ne: [{ $ifNull: ["$firstPurchaseDate", null] }, null] }, 1, 0] } },
      },
    },
  ]);
  const commissionAggregate = Commission.aggregate([
    { $match: { affiliate: { $in: affiliateUserIds } } },
    {
      $group: {
        _id: "$affiliate",
        totalEarnings: {
          $sum: {
            $cond: [
              { $in: ["$status", ACTIVE_COMMISSION_STATUSES] },
              { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
              0,
            ],
          },
        },
        pendingCommissions: {
          $sum: {
            $cond: [
              { $in: ["$status", PENDING_COMMISSION_STATUSES] },
              { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
              0,
            ],
          },
        },
        approvedCommissions: {
          $sum: {
            $cond: [
              { $in: ["$status", APPROVED_COMMISSION_STATUSES] },
              { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
              0,
            ],
          },
        },
        paidCommissions: {
          $sum: {
            $cond: [
              { $in: ["$status", PAID_COMMISSION_STATUSES] },
              { $ifNull: ["$affiliateShareAmount", "$commissionAmount"] },
              0,
            ],
          },
        },
      },
    },
  ]);
  if (session) {
    referralAggregate.session(session);
    commissionAggregate.session(session);
  }
  const [referralStats, commissionStats] = await Promise.all([
    referralAggregate.exec(),
    commissionAggregate.exec(),
  ]);

  const enrollmentByCourse = new Map(enrollmentStats.map((row) => [String(row._id), row.total]));
  const reviewsByCourse = new Map(reviewStats.map((row) => [String(row._id), row]));
  const courseQuery = Course.find({}).select("_id").lean();
  const packageQuery = Package.find({}).select("_id").lean();
  if (session) {
    courseQuery.session(session);
    packageQuery.session(session);
  }
  const [courses, packages] = await Promise.all([courseQuery, packageQuery]);
  const courseOperations = courses.map((course) => {
    const review = reviewsByCourse.get(String(course._id));
    return {
      updateOne: {
        filter: { _id: course._id },
        update: {
          $set: {
            totalEnrollments: enrollmentByCourse.get(String(course._id)) || 0,
            totalReviews: review?.total || 0,
            averageRating: review?.average || 0,
          },
        },
      },
    };
  });
  const packageById = new Map(packageStats.map((row) => [String(row._id), row.total]));
  const packageOperations = packages.map((coursePackage) => ({
    updateOne: {
      filter: { _id: coursePackage._id },
      update: { $set: { totalStudents: packageById.get(String(coursePackage._id)) || 0 } },
    },
  }));
  const referralsByUser = new Map(referralStats.map((row) => [String(row._id), row]));
  const commissionsByUser = new Map(commissionStats.map((row) => [String(row._id), row]));
  const affiliateOperations = affiliateDocuments.map((affiliate) => {
    const referral = referralsByUser.get(String(affiliate.user));
    const commission = commissionsByUser.get(String(affiliate.user));
    return {
      updateOne: {
        filter: { _id: affiliate._id },
        update: {
          $set: {
            totalReferrals: referral?.totalReferrals || 0,
            totalSales: referral?.totalSales || 0,
            totalEarnings: commission?.totalEarnings || 0,
            pendingCommissions: commission?.pendingCommissions || 0,
            approvedCommissions: commission?.approvedCommissions || 0,
            paidCommissions: commission?.paidCommissions || 0,
          },
        },
      },
    };
  });
  const options = session ? { session } : {};
  if (courseOperations.length) await Course.bulkWrite(courseOperations, options);
  if (packageOperations.length) await Package.bulkWrite(packageOperations, options);
  if (affiliateOperations.length) await Affiliate.bulkWrite(affiliateOperations, options);
  return courseOperations.length + packageOperations.length + affiliateOperations.length;
}

async function executeCategory(
  category: ResetDataCategory,
  prepared: PreparedReset,
  session?: ClientSession
): Promise<number> {
  const options = session ? { session } : {};
  const studentIds = prepared.studentIds;
  switch (category) {
    case "studentAccounts": {
      if (!studentIds.length) return 0;
      const affiliatesDeleted = (await Affiliate.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
      const result = await User.deleteMany({ _id: { $in: studentIds }, role: "student" }, options);
      return affiliatesDeleted + (result.deletedCount || 0);
    }
    case "studentEnrollments":
      if (!studentIds.length) return 0;
      return (await Enrollment.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "learningProgress":
      if (!studentIds.length) return 0;
      return (await LessonProgress.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "quizAttempts":
    case "temporaryOperationalRecords":
      return 0;
    case "assignmentSubmissions":
      if (!studentIds.length) return 0;
      return (await StudentSubmission.deleteMany({ student: { $in: studentIds } }, options)).deletedCount || 0;
    case "studentCertificates":
      if (!studentIds.length) return 0;
      return (await Certificate.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "studentNotifications":
      if (!studentIds.length) return 0;
      return (await Notification.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "referralAttribution": {
      const referralQuery = Referral.find({}).distinct("_id");
      if (session) referralQuery.session(session);
      const referralIds = await referralQuery.exec();
      const referralsDeleted = referralIds.length
        ? (await Referral.deleteMany({ _id: { $in: referralIds } }, options)).deletedCount || 0
        : 0;
      const attributionCleared = (
        await User.updateMany({ role: "student", referredBy: { $exists: true } }, { $unset: { referredBy: 1 } }, options)
      ).modifiedCount || 0;
      return referralsDeleted + attributionCleared;
    }
    case "courseOrders": {
      const result = await Order.deleteMany(COURSE_ORDER_FILTER, options);
      return result.deletedCount || 0;
    }
    case "packageOrders": {
      const result = await Order.deleteMany(PACKAGE_ORDER_FILTER, options);
      return result.deletedCount || 0;
    }
    case "paymentRecords":
    case "paymentVerificationSubmissions": {
      const ids = prepared.paymentIdsByCategory[category] || [];
      return ids.length ? (await Payment.deleteMany({ _id: { $in: ids } }, options)).deletedCount || 0 : 0;
    }
    case "affiliateCommissions": {
      const commissionQuery = Commission.find({}).distinct("_id");
      if (session) commissionQuery.session(session);
      const commissionIds = await commissionQuery.exec();
      return commissionIds.length
        ? (await Commission.deleteMany({ _id: { $in: commissionIds } }, options)).deletedCount || 0
        : 0;
    }
    case "walletBalances":
      if (!studentIds.length) return 0;
      return (await Wallet.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "walletTransactions":
      if (!studentIds.length) return 0;
      return (await WalletTransaction.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "withdrawalRequests":
      if (!studentIds.length) return 0;
      return (await WithdrawalRequest.deleteMany({ user: { $in: studentIds } }, options)).deletedCount || 0;
    case "studentReportsStatistics":
      return resetDerivedStatistics(session);
  }
}

async function clearSelectedPaymentProofReferences(prepared: PreparedReset, session?: ClientSession) {
  const options = session ? { session } : {};
  const orderIds = prepared.paymentProofReferences.orderIds;
  if (!orderIds.length) return 0;
  const orderFilter = { _id: { $in: orderIds } };
  const results = [];
  if (prepared.paymentProofReferences.publicIds.length) {
    results.push(
      await Order.updateMany(
        { ...orderFilter, paymentProofPublicId: { $in: prepared.paymentProofReferences.publicIds } },
        { $unset: { paymentProofPublicId: 1 } },
        options
      ),
      await Order.updateMany(
        { ...orderFilter, paymentProof: { $in: prepared.paymentProofReferences.publicIds } },
        { $unset: { paymentProof: 1 } },
        options
      )
    );
  }
  if (prepared.paymentProofReferences.fileNames.length) {
    results.push(await Order.updateMany(
      { ...orderFilter, paymentProof: { $in: prepared.paymentProofReferences.fileNames } },
      { $unset: { paymentProof: 1 } },
      options
    ));
  }
  if (prepared.paymentProofReferences.urls.length) {
    results.push(
      await Order.updateMany(
        { ...orderFilter, paymentProof: { $in: prepared.paymentProofReferences.urls } },
        { $unset: { paymentProof: 1 } },
        options
      ),
      await Order.updateMany(
        { ...orderFilter, paymentProofUrl: { $in: prepared.paymentProofReferences.urls } },
        { $unset: { paymentProofUrl: 1 } },
        options
      )
    );
  }
  return results.reduce((total, result) => total + (result.modifiedCount || 0), 0);
}

async function transactionSupportAvailable() {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Settings.findOne({ key: RESET_LOCK_KEY })
        .select("_id")
        .session(session)
        .lean()
        .exec();
    });
    return true;
  } catch (error) {
    if (isTransactionUnavailable(error)) return false;
    throw error;
  } finally {
    await session.endSession();
  }
}

async function updateAudit(
  auditId: Types.ObjectId,
  values: Record<string, unknown>,
  session?: ClientSession
) {
  await AuditLog.updateOne(
    { _id: auditId },
    { $set: { newValues: values } },
    session ? { session } : {}
  );
}

function selectedCategoryOrder(categories: ResetDataCategory[]) {
  const order: ResetDataCategory[] = [
    "studentEnrollments",
    "learningProgress",
    "quizAttempts",
    "assignmentSubmissions",
    "studentCertificates",
    "studentNotifications",
    "referralAttribution",
    "courseOrders",
    "packageOrders",
    "paymentRecords",
    "paymentVerificationSubmissions",
    "affiliateCommissions",
    "walletBalances",
    "walletTransactions",
    "withdrawalRequests",
    "studentAccounts",
    "studentReportsStatistics",
    "temporaryOperationalRecords",
  ];
  return order.filter((category) => categories.includes(category));
}

export async function resetSelectedOperationalData(input: {
  adminId: Types.ObjectId;
  categories: ResetDataCategory[];
  request: Request;
}) {
  const token = randomUUID();
  if (!await acquireResetLock(token)) {
    throw new ResetDataError("Another data reset is already in progress. Try again shortly.", 409);
  }

  let auditId: Types.ObjectId | undefined;
  let removedMediaCount = 0;
  let currentCategory: ResetDataCategory | undefined;
  const counts: ResetCounts = {};
  const completedCategories: ResetDataCategory[] = [];
  const categories = selectedCategoryOrder(input.categories);

  try {
    const transactionSupported = await transactionSupportAvailable();
    const audit = await AuditLog.create({
      user: input.adminId,
      action: "selected_operational_data_reset",
      entityType: "OperationalDataReset",
      entityId: token,
      oldValues: { categories, labels: categories.map((category) => RESET_DATA_CATEGORY_LABELS[category]) },
      newValues: { status: "in_progress" },
      ipAddress: input.request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
      userAgent: input.request.headers.get("user-agent") || undefined,
    });
    const resetAuditId = audit._id;
    auditId = resetAuditId;

    const preparedReset = await prepareReset(categories);
    try {
      removedMediaCount = await cleanExternalAssets(preparedReset);
    } catch (error) {
      if (error instanceof ResetDataError) removedMediaCount = error.completedMediaCount;
      await updateAudit(resetAuditId, {
        status: "failed_before_database_reset",
        categories,
        mediaFilesRemovedBeforeFailure: removedMediaCount,
        error: error instanceof ResetDataError ? error.message : "External asset cleanup failed.",
      });
      throw error;
    }

    if (transactionSupported) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          for (const category of categories) {
            counts[category] = await executeCategory(category, preparedReset, session);
          }
          if (categories.includes("paymentRecords") || categories.includes("paymentVerificationSubmissions")) {
            counts.paymentProofReferencesCleared = await clearSelectedPaymentProofReferences(preparedReset, session);
          }
          await updateAudit(
            resetAuditId,
            {
              status: "completed",
              categories,
              counts,
              paymentProofFilesRemoved: removedMediaCount,
              sharedPaymentOrProfileAssetsPreserved: preparedReset.sharedAssetsPreserved,
              transactionMode: "mongodb_transaction",
            },
            session
          );
        });
      } catch (error) {
        Object.keys(counts).forEach((key) => delete counts[key]);
        throw error;
      } finally {
        await session.endSession();
      }
    } else {
      for (const category of categories) {
        await updateAudit(resetAuditId, {
          status: "in_progress",
          categories,
          completedCategories,
          currentCategory: category,
          counts,
          paymentProofFilesRemoved: removedMediaCount,
          sharedPaymentOrProfileAssetsPreserved: preparedReset.sharedAssetsPreserved,
          transactionMode: "staged_fallback",
        });
        currentCategory = category;
        counts[category] = await executeCategory(category, preparedReset, undefined);
        completedCategories.push(category);
        currentCategory = undefined;
        await updateAudit(resetAuditId, {
          status: "in_progress",
          categories,
          completedCategories,
          currentCategory: null,
          counts,
          paymentProofFilesRemoved: removedMediaCount,
          sharedPaymentOrProfileAssetsPreserved: preparedReset.sharedAssetsPreserved,
          transactionMode: "staged_fallback",
        });
      }
      if (categories.includes("paymentRecords") || categories.includes("paymentVerificationSubmissions")) {
        counts.paymentProofReferencesCleared = await clearSelectedPaymentProofReferences(preparedReset);
      }
      await updateAudit(resetAuditId, {
        status: "completed",
        categories,
        completedCategories,
        currentCategory: null,
        counts,
        paymentProofFilesRemoved: removedMediaCount,
        sharedPaymentOrProfileAssetsPreserved: preparedReset.sharedAssetsPreserved,
        transactionMode: "staged_fallback",
      });
    }

    try {
      revalidatePath("/", "layout");
      revalidatePath("/admin", "layout");
      revalidatePath("/student", "layout");
      revalidatePath("/dashboard", "layout");
    } catch (error) {
      console.error("Could not revalidate all pages after operational data reset:", error);
    }
    return { categories, counts };
  } catch (error) {
    if (auditId) {
      try {
        await updateAudit(auditId, {
          status: completedCategories.length || currentCategory ? "partial_failure" : "failed",
          categories,
          completedCategories,
          currentCategory: currentCategory || null,
          counts,
          paymentProofFilesRemoved: removedMediaCount,
          error: error instanceof Error ? error.message : "Reset operation failed.",
        });
      } catch (auditError) {
        console.error("Could not update operational data reset audit log:", auditError);
      }
    }
    if (completedCategories.length || currentCategory) {
      try {
        revalidatePath("/", "layout");
        revalidatePath("/admin", "layout");
        revalidatePath("/student", "layout");
        revalidatePath("/dashboard", "layout");
      } catch (revalidationError) {
        console.error("Could not revalidate pages after a partial operational data reset:", revalidationError);
      }
      throw new ResetDataError("Reset did not complete. Some selected records may already be removed; review the audit log.", 500);
    }
    throw error;
  } finally {
    try {
      await releaseResetLock(token);
    } catch (error) {
      console.error("Could not release operational data reset lock:", error);
    }
  }
}
