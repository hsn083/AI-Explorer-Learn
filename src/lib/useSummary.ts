"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export interface Summary {
  referralCode?: string;
  enrollments: any[];
  certificates: any[];
  wallet: { availableBalance: number; pendingBalance: number; totalEarnings: number; totalWithdrawals: number };
  transactions: any[];
  referrals: any[];
  commissions: any[];
  orders: any[];
}

/** Loads the logged-in student's dashboard data from /api/dashboard/summary. */
export function useSummary() {
  const pathname = usePathname();
  const portal = pathname.startsWith("/dashboard") ? "affiliate" : "student";
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/dashboard/summary?portal=${portal}`)
      .then(async (r) => {
        const d = await readApiResponse(r);
        if (!r.ok) throw new Error(d.error || "Failed to load");
        if (!cancelled) setData(d);
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [portal]);

  return { data, loading, error };
}
