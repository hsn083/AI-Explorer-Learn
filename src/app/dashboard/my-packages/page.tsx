"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox, EmptyBox } from "@/components/dashboard/State";
import { formatPrice } from "@/lib/catalog-helpers";

export default function MyPackagesPage() {
  const { data, loading, error } = useSummary();
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load packages"} />;

  const owned = data.orders.filter((o) => ["approved", "paid"].includes(o.status) && o.package);

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">My Packages</h1>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <h2 className="font-semibold text-text">Active Packages</h2>
          <p className="text-slate-500 text-sm">{owned.length} package{owned.length === 1 ? "" : "s"} · Lifetime access</p>
        </div>
        <Button variant="outline" size="sm" asChild><Link href="/packages">Browse All Packages</Link></Button>
      </div>

      {owned.length === 0 ? (
        <EmptyBox title="No packages yet" hint="Approved package purchases will show up here." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
          {owned.map((o) => (
            <Card key={o._id} className="min-w-0">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="break-words text-sm sm:text-lg">{o.package.name}</CardTitle>
                <CardDescription className="break-all text-[10px] sm:text-sm">Order {o.invoiceNumber}</CardDescription>
              </CardHeader>
              <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
                <p className="mb-2 break-words text-lg font-bold text-primary sm:text-3xl">{formatPrice(o.amount)}</p>
                <p className="mb-3 break-words text-[11px] text-slate-600 sm:mb-4 sm:text-sm">Purchased {new Date(o.createdAt).toLocaleDateString()}.</p>
                <Button variant="outline" size="sm" fullWidth className="min-h-11" asChild><Link href="/dashboard/my-courses">Access Courses</Link></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
