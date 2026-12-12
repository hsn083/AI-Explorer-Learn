export const RESET_DATA_CATEGORY_IDS = [
  "studentAccounts",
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
  "studentReportsStatistics",
  "temporaryOperationalRecords",
] as const;

export type ResetDataCategory = (typeof RESET_DATA_CATEGORY_IDS)[number];

export const RESET_DATA_GROUPS: Array<{
  title: string;
  categories: Array<{
    id: ResetDataCategory;
    label: string;
    description?: string;
  }>;
}> = [
  {
    title: "Students & Learning",
    categories: [
      { id: "studentAccounts", label: "Student Accounts & Profiles" },
      { id: "studentEnrollments", label: "Student Enrollments" },
      { id: "learningProgress", label: "Learning Progress" },
      {
        id: "quizAttempts",
        label: "Quiz Attempts",
        description: "No separate quiz-attempt records are currently persisted.",
      },
      { id: "assignmentSubmissions", label: "Assignment Submissions" },
      { id: "studentCertificates", label: "Student Certificates" },
      { id: "studentNotifications", label: "Student Notifications" },
      { id: "referralAttribution", label: "Referral Attribution" },
    ],
  },
  {
    title: "Orders & Payments",
    categories: [
      { id: "courseOrders", label: "Course Orders" },
      { id: "packageOrders", label: "Package Orders" },
      {
        id: "paymentRecords",
        label: "Payment Records",
        description: "Approved and refunded payment records.",
      },
      {
        id: "paymentVerificationSubmissions",
        label: "Payment Verification Submissions",
        description: "Pending and rejected payment submissions.",
      },
    ],
  },
  {
    title: "Affiliate & Wallet",
    categories: [
      { id: "affiliateCommissions", label: "Affiliate Commissions" },
      { id: "walletBalances", label: "Wallet Balances" },
      { id: "walletTransactions", label: "Wallet Transactions" },
      { id: "withdrawalRequests", label: "Withdrawal Requests & History" },
    ],
  },
  {
    title: "Other Data",
    categories: [
      {
        id: "studentReportsStatistics",
        label: "Student-related Reports & Statistics",
        description: "Recalculates stored counters from remaining records; preserves courses and packages.",
      },
      {
        id: "temporaryOperationalRecords",
        label: "Temporary Operational Records",
        description: "No separate temporary-record collection is currently used; audit logs are preserved.",
      },
    ],
  },
];

export const RESET_DATA_CATEGORY_LABELS = Object.fromEntries(
  RESET_DATA_GROUPS.flatMap((group) => group.categories.map(({ id, label }) => [id, label]))
) as Record<ResetDataCategory, string>;
