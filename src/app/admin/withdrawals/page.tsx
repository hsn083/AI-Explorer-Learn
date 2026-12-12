"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

export default function AdminWithdrawalsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/admin/resources/withdrawals?limit=100");
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load withdrawals.");
      setItems(data.items || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load withdrawals.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);
  const filtered = status === "all" ? items : items.filter((item) => item.status === status);
  const action = async (id: string, withdrawalAction: "approve" | "reject" | "pay", reason = "", transactionReference = "") => {
    try {
      const response = await apiFetch(`/api/admin/withdrawals/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: withdrawalAction, reason, transactionReference }) });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not process withdrawal.");
      toast.success("Withdrawal updated.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not process withdrawal.");
    }
  };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-medium text-primary">Payout queue</p><h1 className="text-3xl font-bold text-text">Withdrawal Requests</h1></div><select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm"><option value="all">All statuses</option><option value="PENDING_ADMIN_REVIEW">Pending review</option><option value="APPROVED">Approved</option><option value="PAID">Paid</option><option value="REJECTED">Rejected</option></select></div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">{loading ? <p className="p-6 text-sm text-slate-500">Loading...</p> : filtered.length === 0 ? <p className="p-6 text-sm text-slate-500">No withdrawal requests found.</p> : (
        <table className="w-full min-w-[760px] text-sm"><thead className="border-b border-slate-100 text-left text-xs uppercase text-slate-500"><tr><th className="p-4">Student</th><th className="p-4">Amount</th><th className="p-4">Payment destination</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((item) => (
          <tr key={item._id}>
            <td className="p-4">
              {typeof item.user === "object" && item.user !== null
                ? <><span className="block">{item.user.name || "Student"}</span><span className="text-xs text-slate-500">{item.user.email || String(item.user._id || "")}</span></>
                : String(item.user || "Unknown student")}
            </td>
            <td className="p-4 font-semibold">{formatPrice(item.amount)}</td>
            <td className="p-4">{item.paymentMethod}<br/><span className="text-xs text-slate-500">{item.accountTitle} · {item.accountNumber}</span></td>
            <td className="p-4">{item.status}</td>
            <td className="p-4"><div className="flex flex-wrap gap-2">{["pending","PENDING_ADMIN_REVIEW","processing","APPROVED","approved"].includes(item.status) && <Button size="sm" onClick={() => action(item._id, "approve")}>Approve</Button>}<Button size="sm" variant="outline" onClick={() => { const reference = window.prompt("Payment transaction reference"); if (reference) void action(item._id, "pay", "", reference); }}>Mark paid</Button><Button size="sm" variant="destructive" onClick={() => { const reason = window.prompt("Rejection reason"); if (reason) void action(item._id, "reject", reason); }}>Reject</Button></div></td>
          </tr>
        ))}</tbody></table>
      )}</div>
    </div>
  );
}
