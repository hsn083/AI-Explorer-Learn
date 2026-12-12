"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopNav } from "@/components/dashboard/TopNav";
import { useCallback, useState } from "react";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMobileMenuOpen(false), []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar mobileMenuOpen={mobileMenuOpen} onMobileClose={closeMenu} />
      <div className="lg:ml-64 flex min-h-screen flex-col">
        <TopNav onMenuOpen={() => setMobileMenuOpen(true)} menuOpen={mobileMenuOpen} />
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
