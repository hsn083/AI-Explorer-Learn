"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

interface ReviewPayment {
  _id: string;
  amount: number;
  method: string;
  status: string;
  transactionId?: string;
  proofUrl?: string;
  receiptUrl?: string;
  createdAt: string;
  user?: { name: string; email: string };
  order?: {
    orderNumber?: string;
    invoiceNumber: string;
    package?: { name: string };
    course?: { title: string };
    deletedCourseSnapshot?: { title: string };
  };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<ReviewPayment[]>([]);
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ReviewPayment | null>(null);
  const [previewPayment, setPreviewPayment] = useState<ReviewPayment | null>(null);
  const [notes, setNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ status });
      if (search.trim()) query.set("search", search.trim());
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const response = await apiFetch(`/api/admin/payments/approve?${query}`);
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Failed to load payments.");
      setPayments(data.payments || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load payments.");
    } finally {
      setLoading(false);
    }
  }, [status, search, from, to]);

  useEffect(() => { load(); }, [load]);

  const act = async (action: "approve" | "reject") => {
    if (!selected) return;
    if (action === "reject" && !rejectionReason.trim()) {
      toast.error("Add a rejection reason before rejecting this payment.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch("/api/admin/payments/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: selected._id,
          action,
          adminNotes: notes || undefined,
          rejectionReason: action === "reject" ? rejectionReason.trim() : undefined,
        }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Action failed.");
      toast.success(data.message);
      setSelected(null);
      setNotes("");
      setRejectionReason("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const titleFor = (payment: ReviewPayment) =>
    payment.order?.package?.name
      ? `${payment.order.package.name} Package`
      : payment.order?.course?.title || payment.order?.deletedCourseSnapshot?.title || "Order";

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text">Payment Verification</h1>
          <p className="mt-1 text-sm text-slate-500">Review manual payments and purchase history.</p>
        </div>
        <Button variant="outline" size="sm" asChild><Link href="/admin">Back to dashboard</Link></Button>
      </div>

      <div className="mb-6 grid gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:grid-cols-5">
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="pending">Pending payments</option>
          <option value="approved">Approved payments</option>
          <option value="rejected">Rejected payments</option>
          <option value="all">All statuses</option>
        </select>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Student, order, course..." className="rounded-xl border border-slate-200 px-3 py-2 text-sm md:col-span-2" />
        <input type="date" aria-label="From date" value={from} onChange={(event) => setFrom(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input type="date" aria-label="To date" value={to} onChange={(event) => setTo(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
      </div>

      <p className="mb-4 text-sm text-slate-500">{loading ? "Loading..." : `${payments.length} payment submission${payments.length === 1 ? "" : "s"}`}</p>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {payments.map((payment) => (
          <article key={payment._id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="space-y-2 p-5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-text">{titleFor(payment)}</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-700">{payment.status}</span>
              </div>
              <p><span className="text-slate-500">Student:</span> {payment.user?.name} · {payment.user?.email}</p>
              <p><span className="text-slate-500">Order:</span> <span className="font-mono">{payment.order?.orderNumber || payment.order?.invoiceNumber}</span></p>
              <p><span className="text-slate-500">Amount:</span> {formatPrice(payment.amount)}</p>
              <p><span className="text-slate-500">Method:</span> {payment.method}</p>
              <p><span className="text-slate-500">Transaction ID:</span> {payment.transactionId || "Not provided"}</p>
              <p><span className="text-slate-500">Submitted:</span> {new Date(payment.createdAt).toLocaleString()}</p>
              {payment.receiptUrl && !payment.proofUrl && (
                <a href={payment.receiptUrl} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">View legacy receipt</a>
              )}
              {payment.proofUrl && (
                <Button size="sm" variant="outline" fullWidth onClick={() => setPreviewPayment(payment)}>
                  Preview payment screenshot
                </Button>
              )}
              {payment.status === "pending" && <Button size="sm" fullWidth className="mt-2" onClick={() => setSelected(payment)}>Review Payment</Button>}
            </div>
          </article>
        ))}
      </div>
      {!loading && payments.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center">
          <h2 className="text-xl font-bold text-text">No matching payments</h2>
          <p className="mt-2 text-sm text-slate-500">Try another status or search filter.</p>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-7">
            <h2 className="text-2xl font-bold text-text">Review Payment</h2>
            <p className="mb-5 mt-1 text-sm text-slate-500">{selected.user?.email} · {formatPrice(selected.amount)}</p>
            <label className="block text-sm font-medium text-text">
              Admin notes (optional)
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={2} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
            </label>
            <label className="mt-4 block text-sm font-medium text-text">
              Rejection reason (required to reject)
              <textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} maxLength={1000} rows={3} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
            </label>
            <div className="mt-6 space-y-3">
              <Button fullWidth disabled={busy} onClick={() => act("approve")}>Approve Payment</Button>
              <Button fullWidth variant="destructive" disabled={busy} onClick={() => act("reject")}>Reject Payment</Button>
              <Button fullWidth variant="ghost" disabled={busy} onClick={() => setSelected(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {previewPayment && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4" onClick={() => setPreviewPayment(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Payment screenshot preview"
            className="w-full max-w-5xl rounded-2xl bg-white p-4 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-text">Payment screenshot</h2>
                <p className="text-xs text-slate-500">{previewPayment.user?.name} · {formatPrice(previewPayment.amount)}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setPreviewPayment(null)}>Close</Button>
            </div>
            <img
              src={previewPayment.proofUrl}
              alt="Full payment screenshot submitted for verification"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="mx-auto max-h-[78vh] max-w-full rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
