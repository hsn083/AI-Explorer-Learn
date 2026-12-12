"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox } from "@/components/dashboard/State";
import { formatPrice } from "@/lib/catalog-helpers";
import { getAffiliateShareAmount } from "@/lib/commission-share";

export default function AffiliateDashboardPage() {
  const { data, loading, error } = useSummary();
  const [copied, setCopied] = useState(false);
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load affiliate data"} />;

  const link = `${typeof window !== "undefined" ? window.location.origin : ""}/register?ref=${data.referralCode}`;
  const converted = data.referrals.filter((r) => r.firstPurchaseDate).length;
  const pendingCommission = data.commissions
    .filter((c) => ["pending", "PENDING_APPROVAL"].includes(c.status))
    .reduce((sum, commission) => sum + getAffiliateShareAmount(commission), 0);

  const stats = [
    { label: "Total Earnings", value: formatPrice(data.wallet.totalEarnings) },
    { label: "Total Referrals", value: data.referrals.length },
    { label: "Converted Sales", value: converted },
    { label: "Pending Commission", value: formatPrice(pendingCommission) },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">Affiliate Dashboard</h1>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="min-w-0 p-3 text-center sm:p-6">
            <div className="mb-2 break-words text-xl font-bold text-primary sm:text-3xl">{s.value}</div>
            <div className="break-words text-[11px] text-slate-500 sm:text-sm">{s.label}</div>
          </Card>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm mb-8">
        <h2 className="font-semibold text-text mb-2">Your Referral Link</h2>
        <p className="text-slate-500 text-sm mb-3">Share this link. You earn a commission when a student you referred has their first payment approved.</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <code className="flex-1 font-mono text-sm bg-slate-50 px-3 py-3 rounded-xl text-primary break-all">{link}</code>
          <Button variant="outline" onClick={copy}>{copied ? "Copied!" : "Copy"}</Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h2 className="font-semibold text-text mb-4">Referral Activity</h2>
        {data.referrals.length === 0 ? (
          <p className="text-slate-500 text-sm">No referrals yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {data.referrals.map((r) => (
              <div key={r._id} className="flex justify-between py-3">
                <span className="text-text">{r.referred?.name || "Student"}</span>
                <span className="text-slate-500">
                  {r.firstPurchaseDate ? `Purchased · ${formatPrice(r.commissionEarned)} commission` : "Signed up"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
