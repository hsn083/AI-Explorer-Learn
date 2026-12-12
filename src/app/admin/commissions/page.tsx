"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

export default function AdminCommissionsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/admin/resources/commissions?limit=100");
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load commissions.");
      setItems(data.items || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load commissions.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);
  const filtered = status === "all" ? items : items.filter((item) => item.status === status);
  const action = async (id: string, commissionAction: "approve" | "reject", reason = "") => {
    try {
      const response = await apiFetch(`/api/admin/commissions/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: commissionAction, reason }) });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not process commission.");
      toast.success("Commission processed.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not process commission.");
    }
  };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-medium text-primary">Affiliate ledger</p><h1 className="text-3xl font-bold text-text">Affiliate Commissions</h1></div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm"><option value="all">All statuses</option><option value="PENDING_APPROVAL">Pending approval</option><option value="pending">Pending</option><option value="available">Available</option><option value="APPROVED">Approved</option><option value="PAID">Paid</option><option value="REJECTED">Rejected</option></select>
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading...</p> : filtered.length === 0 ? <p className="p-6 text-sm text-slate-500">No commissions found.</p> : (
          <table className="w-full min-w-[1050px] text-sm"><thead className="border-b border-slate-100 text-left text-xs uppercase text-slate-500"><tr><th className="p-4">Affiliate</th><th className="p-4">Sale</th><th className="p-4">Rate</th><th className="p-4">Generated commission</th><th className="p-4">Student share</th><th className="p-4">AI Explorer share</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{filtered.map((item) => (
              <tr key={item._id}>
                <td className="p-4">
                  {typeof item.affiliate === "object" && item.affiliate !== null
                    ? <><span className="block">{item.affiliate.name || "Affiliate"}</span><span className="text-xs text-slate-500">{item.affiliate.email || String(item.affiliate._id || "")}</span></>
                    : String(item.affiliate || "Unknown affiliate")}
                </td>
                <td className="p-4">{formatPrice(item.saleAmount)}</td>
                <td className="p-4">{item.commissionRate}%</td>
                <td className="p-4 font-semibold">{formatPrice(item.commissionAmount)}</td>
                <td className="p-4">{formatPrice(item.affiliateShareAmount ?? item.commissionAmount)}{item.affiliateSharePercent != null && <span className="ml-1 text-slate-500">({item.affiliateSharePercent}%)</span>}</td>
                <td className="p-4">{formatPrice(item.platformShareAmount ?? 0)}{item.platformSharePercent != null && <span className="ml-1 text-slate-500">({item.platformSharePercent}%)</span>}</td>
                <td className="p-4">{item.status}</td>
                <td className="p-4"><div className="flex gap-2">{["pending","PENDING_APPROVAL"].includes(item.status) && <><Button size="sm" onClick={() => action(item._id, "approve")}>Approve</Button><Button size="sm" variant="destructive" onClick={() => { const reason = window.prompt("Rejection reason"); if (reason) void action(item._id, "reject", reason); }}>Reject</Button></>}</div></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
