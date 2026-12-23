"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

interface AdminOrder {
  _id: string;
  orderNumber?: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  user?: { name: string; email: string };
  course?: { title: string };
  deletedCourseSnapshot?: { title: string };
  deletedCourseSnapshots?: Array<{ id: string; title: string }>;
  package?: { name: string };
  payments: Array<{ _id: string; status: string; method: string; transactionId?: string; proofFileName?: string; createdAt: string }>;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirmingOrderId, setConfirmingOrderId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ status });
      if (search.trim()) query.set("search", search.trim());
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const response = await apiFetch(`/api/admin/orders?${query}`);
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load orders.");
      setOrders(data.orders || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [status, search, from, to]);

  useEffect(() => { load(); }, [load]);

  const confirmWhatsAppPayment = async (order: AdminOrder) => {
    if (!window.confirm(`Confirm that payment for order ${order.orderNumber || order.invoiceNumber} was received on WhatsApp?`)) return;
    setConfirmingOrderId(order._id);
    try {
      const response = await apiFetch("/api/admin/payments/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order._id,
          action: "approve",
          adminNotes: "Payment confirmed via WhatsApp in Orders Management.",
        }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not confirm payment.");
      toast.success("Payment confirmed and package access activated.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not confirm payment.");
    } finally {
      setConfirmingOrderId("");
    }
  };

  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-2xl font-bold text-text">Orders Management</h1>
      <p className="mt-1 text-sm text-slate-500">Search and filter course and package purchase history.</p>
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:grid-cols-5">
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All statuses</option>
          <option value="pending">Awaiting payment</option>
          <option value="pending_verification">Pending verification</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Student, course, package..." className="rounded-xl border border-slate-200 px-3 py-2 text-sm md:col-span-2" />
        <input type="date" aria-label="From date" value={from} onChange={(event) => setFrom(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" aria-label="To date" value={to} onChange={(event) => setTo(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
      </div>
      <p className="my-4 text-sm text-slate-500">{loading ? "Loading..." : `${orders.length} orders`}</p>
      <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-slate-100 text-slate-500">
            <tr>{["Order", "Student", "Course / Package", "Amount", "Payment", "Date", "Status", "Actions"].map((item) => <th key={item} className="p-4 font-medium">{item}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order) => {
              const payment = order.payments[0];
              return (
                <tr key={order._id}>
                  <td className="p-4 font-mono text-xs">{order.orderNumber || order.invoiceNumber}</td>
                  <td className="p-4">{order.user?.name}<br /><span className="text-xs text-slate-500">{order.user?.email}</span></td>
                  <td className="p-4">
                    {order.package?.name ? `${order.package.name} Package` : order.course?.title || order.deletedCourseSnapshot?.title || "Course"}
                    {order.deletedCourseSnapshots?.map((snapshot) => (
                      <span key={snapshot.id} className="mt-1 block text-xs text-slate-500">At deletion: {snapshot.title}</span>
                    ))}
                  </td>
                  <td className="p-4">{formatPrice(order.amount)}</td>
                  <td className="p-4">{payment ? `${payment.method} · ${payment.status}` : "Not submitted"}</td>
                  <td className="p-4">{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td className="p-4 capitalize">{order.status.replace(/_/g, " ")}</td>
                  <td className="p-4">
                    {order.package && ["pending", "pending_verification", "rejected"].includes(order.status) ? (
                      <Button
                        size="sm"
                        onClick={() => void confirmWhatsAppPayment(order)}
                        disabled={Boolean(confirmingOrderId)}
                      >
                        {confirmingOrderId === order._id ? "Confirming..." : "Confirm WhatsApp payment"}
                      </Button>
                    ) : ["approved", "paid"].includes(order.status) ? (
                      <span className="text-xs text-green-700">Confirmed</span>
                    ) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && orders.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No orders match those filters.</p>}
      </div>
      <div className="mt-4"><Button variant="outline" onClick={load} disabled={loading}>Refresh orders</Button></div>
    </div>
  );
}
