"use client";

import Link from "next/link";
import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox } from "@/components/dashboard/State";
import { formatPrice } from "@/lib/catalog-helpers";

export default function DashboardPage() {
  const { data, loading, error } = useSummary();
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load dashboard"} />;

  const completed = data.enrollments.filter((e) => e.status === "completed").length;
  const cards = [
    { label: "Enrolled Courses", value: data.enrollments.length, icon: "📚", tone: "bg-blue-50 text-blue-600" },
    { label: "Completed", value: completed, icon: "✅", tone: "bg-green-50 text-green-600" },
    { label: "Certificates", value: data.certificates.length, icon: "🏆", tone: "bg-purple-50 text-purple-600" },
    { label: "Available Balance", value: formatPrice(data.wallet.availableBalance), icon: "💰", tone: "bg-indigo-50 text-indigo-600" },
  ];

  const pending = data.orders.filter((o) => ["pending", "pending_verification"].includes(o.status));

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">Dashboard</h1>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm">{c.label}</p>
              <p className="text-2xl font-bold text-text">{c.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.tone}`}>{c.icon}</div>
          </div>
        ))}
      </div>

      {pending.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl p-5 mb-8 text-sm">
          You have {pending.length} payment{pending.length > 1 ? "s" : ""} waiting for admin verification.{" "}
          <Link href="/dashboard/orders" className="font-semibold underline">View orders</Link>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h3 className="font-bold text-text mb-4">Continue Learning</h3>
        {data.enrollments.length === 0 ? (
          <p className="text-slate-500 text-sm">
            You are not enrolled in any course yet.{" "}
            <Link href="/packages" className="text-primary font-medium hover:underline">Browse packages</Link>
          </p>
        ) : (
          <div className="space-y-3">
            {data.enrollments.slice(0, 5).map((e) => (
              <Link key={e._id} href={`/dashboard/my-courses/${e.course?._id}`} className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-sm transition-colors">
                <span className="font-medium text-text">{e.course?.title}</span>
                <span className="text-slate-500">{e.progressPercent}%</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
