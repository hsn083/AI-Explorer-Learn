import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

export default function PaymentConfirmationPage({
  searchParams,
}: {
  searchParams: { invoice?: string; amount?: string };
}) {
  const amount = Number(searchParams.amount);
  return (
    <main className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="mx-auto max-w-md pt-10 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
          <span className="text-4xl font-bold text-primary">✓</span>
        </div>
        <h1 className="mb-4 text-3xl font-bold text-text">Payment Submitted</h1>
        <p className="mb-8 text-slate-600">
          Your proof is pending admin verification. Course and package access will only be activated after approval.
        </p>
        <div className="mb-8 rounded-2xl border border-slate-100 bg-white p-6 text-left">
          <h2 className="mb-3 font-medium text-text">Order details</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">Order reference</p>
              <p className="break-all font-medium text-primary">{searchParams.invoice || "-"}</p>
            </div>
            <div>
              <p className="text-slate-500">Amount</p>
              <p className="font-bold text-primary">{Number.isFinite(amount) ? formatPrice(amount) : "-"}</p>
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <Button fullWidth asChild><Link href="/student/orders">View My Orders</Link></Button>
          <Button variant="outline" fullWidth asChild><Link href="/courses">Browse Courses</Link></Button>
        </div>
      </div>
    </main>
  );
}
