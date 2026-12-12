"use client";

import Link from "next/link";
import { useSummary } from "@/lib/useSummary";
import { EmptyBox, ErrorBox, LoadingBox } from "@/components/dashboard/State";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

function getStatusLabel(status: string) {
  switch (status) {
    case "pending": return "Awaiting payment";
    case "pending_verification": return "Pending verification";
    case "approved":
    case "paid": return "Approved";
    case "rejected": return "Rejected";
    default: return status.replaceAll("_", " ");
  }
}

export default function StudentOrdersPage() {
  const { data, loading, error } = useSummary();
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load orders"} />;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-text">My Orders & Purchases</h1>
      {data.orders.length === 0 ? (
        <EmptyBox title="No purchases yet" hint="Your course and package orders will appear here." />
      ) : (
        <div className="space-y-4">
          {data.orders.map((order: any) => {
            const latestPayment = order.payments?.[0];
            const itemName = order.package?.name
              ? `${order.package.name} Package`
              : order.course?.title || order.deletedCourseSnapshot?.title || "Course";
            return (
              <article key={order._id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-text">{itemName}</p>
                    {order.deletedCourseSnapshots?.map((snapshot: { id: string; title: string }) => (
                      <p key={snapshot.id} className="mt-1 text-xs text-slate-500">Course included at deletion: {snapshot.title}</p>
                    ))}
                    <p className="mt-1 font-mono text-xs text-slate-500">{order.orderNumber || order.invoiceNumber}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{formatPrice(order.amount)}</p>
                    <span className="mt-1 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
                      {getStatusLabel(order.status)}
                    </span>
                  </div>
                </div>
                {latestPayment && (
                  <div className="mt-4 border-t border-slate-100 pt-4 text-sm">
                    <p className="text-slate-600">
                      Payment: <span className="font-medium capitalize">{latestPayment.method?.replaceAll("_", " ") || "Manual"}</span>
                      {latestPayment.transactionId && <> · Transaction ID: <span className="font-mono">{latestPayment.transactionId}</span></>}
                    </p>
                    {latestPayment.rejectionReason && (
                      <p className="mt-2 text-red-700">Rejection reason: {latestPayment.rejectionReason}</p>
                    )}
                  </div>
                )}
                {order.status === "rejected" && (
                  <Button className="mt-4" size="sm" asChild>
                    <Link href={`/payments?order=${encodeURIComponent(order.orderNumber || order.invoiceNumber)}`}>
                      Resubmit payment proof
                    </Link>
                  </Button>
                )}
                {["pending", "pending_verification"].includes(order.status) && (
                  <Button className="mt-4" size="sm" variant="outline" asChild>
                    <Link href={`/payments?order=${encodeURIComponent(order.orderNumber || order.invoiceNumber)}`}>
                      {order.status === "pending_verification" ? "View payment status" : "Continue payment"}
                    </Link>
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
