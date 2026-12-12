"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";

export default function ReportsPage() {
  const [report, setReport] = useState<Record<string, any> | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const load = async () => {
    try {
      const response = await apiFetch(`/api/admin/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load reports.");
      setReport(data.report);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load reports.");
    }
  };
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const numberFields = report ? Object.entries(report).filter(([, value]) => typeof value === "number") : [];
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-medium text-primary">Database analytics</p><h1 className="mt-1 text-3xl font-bold text-text">Reports & Analytics</h1></div>
        <div className="flex gap-2"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" /><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" /><Button variant="outline" onClick={load}>Filter</Button><a href={`/api/admin/reports?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&format=csv`} className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">Export CSV</a></div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {numberFields.map(([key, value]) => <div key={key} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm capitalize text-slate-500">{key.replace(/([A-Z])/g," $1")}</p><p className="mt-2 text-2xl font-bold text-primary">{typeof value === "number" ? value.toLocaleString() : value}</p></div>)}
      </div>
      {report && report.monthlyRevenue?.length > 0 && <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">Monthly revenue</h2><div className="mt-4 space-y-2">{report.monthlyRevenue.map((row: any) => <div key={row._id} className="flex justify-between border-b border-slate-100 pb-2 text-sm"><span>{row._id}</span><span className="font-semibold">{row.revenue.toLocaleString()} PKR · {row.orders} orders</span></div>)}</div></div>}
    </div>
  );
}
