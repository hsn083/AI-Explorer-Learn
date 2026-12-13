"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Search, User as UserIcon } from "lucide-react";
import { DashboardBrand } from "@/components/dashboard/DashboardBrand";

interface Me {
  name: string;
  email: string;
  role: string;
}

export function TopNav({
  onMenuOpen,
  menuOpen,
}: {
  onMenuOpen: () => void;
  menuOpen: boolean;
}) {
  const [me, setMe] = useState<Me | null>(null);
  const pathname = usePathname();
  const portal = pathname.startsWith("/dashboard") ? "affiliate" : "student";
  const dashboardHome = portal === "affiliate" ? "/dashboard" : "/student";

  useEffect(() => {
    apiFetch(`/api/auth/me?portal=${portal}`)
      .then((r) => (r.ok ? readApiResponse(r) : null))
      .then((d) => d?.user && setMe(d.user))
      .catch(() => {});
  }, [portal]);

  const initial = me?.name?.charAt(0).toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-100 bg-white px-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button type="button" onClick={onMenuOpen} aria-label="Open dashboard menu" aria-expanded={menuOpen} aria-controls="dashboard-mobile-navigation" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <div className="lg:hidden">
          <DashboardBrand href={dashboardHome} compact />
        </div>
        <div className="hidden truncate text-sm font-semibold text-slate-600 sm:block lg:block">Dashboard</div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search courses, lessons..."
            className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 w-64"
          />
        </div>
        {me && ["admin", "super_admin"].includes(me.role) && (
          <Link href="/admin" className="text-sm font-medium text-primary hover:underline">Admin</Link>
        )}
        <button className="p-2 text-slate-500 rounded-xl hover:bg-slate-100 hover:text-primary transition-colors" aria-label="Notifications">
          <Bell className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold">
            {initial}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-text">{me?.name || "Loading..."}</p>
            <p className="text-xs text-slate-500">{me?.email || ""}</p>
          </div>
          <UserIcon className="w-4 h-4 text-slate-400" />
        </div>
      </div>
    </header>
  );
}
