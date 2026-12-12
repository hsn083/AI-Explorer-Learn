import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CreditCard,
  Package,
  ShoppingCart,
  Users,
} from "lucide-react";
import dbConnect from "@/lib/db";
import { Category, Commission, Course, Order, Package as CoursePackage, Payment, User } from "@/models";
import { formatPrice } from "@/lib/catalog-helpers";

export default async function AdminHome() {
  await dbConnect();
  const [students, instructors, courses, packages, categories, orders, pendingPayments, platformCommissionShare] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "instructor" }),
    Course.countDocuments(),
    CoursePackage.countDocuments(),
    Category.countDocuments(),
    Order.countDocuments(),
    Payment.countDocuments({ status: "pending" }),
    Commission.aggregate([
      { $match: { status: { $nin: ["rejected", "REJECTED", "reversed"] } } },
      { $group: { _id: null, total: { $sum: { $ifNull: ["$platformShareAmount", 0] } } } },
    ]),
  ]);

  const stats = [
    { label: "Students", value: students, icon: Users, href: "/admin/students" },
    { label: "Instructors", value: instructors, icon: Users, href: "/admin/instructors" },
    { label: "Courses", value: courses, icon: BookOpen, href: "/admin/courses" },
    { label: "Packages", value: packages, icon: Package, href: "/admin/packages" },
    { label: "Categories", value: categories, icon: BookOpen, href: "/admin/categories" },
    { label: "Orders", value: orders, icon: ShoppingCart, href: "/admin/orders" },
    { label: "Payments awaiting review", value: pendingPayments, icon: CreditCard, href: "/admin/payments" },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">AI Explorer</p>
          <h1 className="mt-1 text-3xl font-bold text-text">Dashboard Overview</h1>
          <p className="mt-2 text-sm text-slate-500">A live snapshot of platform activity and administration tools.</p>
        </div>
        <Link href="/admin/payments" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
          Review pending payments <ArrowRight size={16} />
        </Link>
      </div>

      <section aria-label="Platform metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link href={href} key={label} className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="break-words text-xs text-slate-500 sm:text-sm">{label}</span>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:h-10 sm:w-10"><Icon size={19} /></span>
            </div>
            <p className="mt-3 text-2xl font-bold text-text sm:text-3xl">{value.toLocaleString()}</p>
          </Link>
        ))}
      </section>
      <section aria-label="Affiliate commission overview" className="mt-6">
        <Link href="/admin/commissions" className="block rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md">
          <span className="text-sm text-slate-500">AI Explorer share generated</span>
          <p className="mt-2 text-2xl font-bold text-text">{formatPrice(platformCommissionShare[0]?.total || 0)}</p>
        </Link>
      </section>
    </div>
  );
}
