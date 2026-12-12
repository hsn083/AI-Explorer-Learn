"use client";

import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox, EmptyBox } from "@/components/dashboard/State";
import { formatPrice } from "@/lib/catalog-helpers";

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  pending_verification: "bg-amber-50 text-amber-700",
  approved: "bg-green-50 text-green-700",
  paid: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700",
};

export default function TransactionsPage() {
  const { data, loading, error } = useSummary();
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load transactions"} />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">Orders & Transactions</h1>
      {data.orders.length === 0 ? (
        <EmptyBox title="No orders yet" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-slate-500 border-b border-slate-100">
              <tr>
                <th className="p-4">Order</th><th className="p-4">Item</th><th className="p-4">Amount</th><th className="p-4">Date</th><th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.orders.map((o) => (
                <tr key={o._id}>
                  <td className="p-4 font-mono text-xs">{o.orderNumber || o.invoiceNumber}</td>
                  <td className="p-4">{o.package?.name ? `${o.package.name} Package` : o.course?.title}</td>
                  <td className="p-4">{formatPrice(o.amount)}</td>
                  <td className="p-4">{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td className="p-4"><span className={`badge ${statusStyle[o.status] || "bg-slate-100 text-slate-600"}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
