"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  BadgePercent,
  BookOpen,
  BriefcaseBusiness,
  CreditCard,
  FileText,
  HandCoins,
  LayoutDashboard,
  ListTree,
  LockKeyhole,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  UserCircle,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";

const iconBySlug = {
  courses: BookOpen,
  categories: ListTree,
  packages: Package,
  lessons: FileText,
  instructors: BriefcaseBusiness,
  students: Users,
  orders: ShoppingCart,
  payments: CreditCard,
  affiliates: Users,
  commissions: BadgePercent,
  wallets: Wallet,
  withdrawals: HandCoins,
  reports: Activity,
  profile: UserCircle,
  security: LockKeyhole,
} as const;

const navItems = [
  { title: "Dashboard Overview", href: "/admin", icon: LayoutDashboard },
  { title: "Payment Method Settings", href: "/admin/payment-methods", icon: Settings },
  ...ADMIN_SECTIONS.map((section) => ({
    title: section.title,
    href: `/admin/${section.slug}`,
    icon: iconBySlug[section.slug],
  })),
];

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      {navItems.map(({ title, href, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            href={href}
            key={title}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              active ? "bg-primary/10 text-primary" : "text-slate-600 hover:bg-slate-100 hover:text-primary"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {title}
          </Link>
        );
      })}
    </>
  );
}

export function AdminSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-slate-100 bg-white lg:flex">
        <Link href="/admin" className="flex h-16 items-center gap-3 border-b border-slate-100 px-6">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary font-bold text-white">AI</span>
          <span className="font-bold text-lg text-navy">AI Explorer <span className="text-xs font-medium text-slate-400">ADMIN</span></span>
        </Link>
        <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-4">
          <NavigationLinks />
        </nav>
      </aside>
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white p-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-controls="admin-mobile-navigation"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Menu className="h-4 w-4" />
          Administration menu
        </button>
      </div>
      {mobileOpen && (
        <div className="mobile-menu-overlay fixed inset-0 z-[70] lg:hidden">
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close admin menu" className="absolute inset-0 bg-slate-950/50" />
          <aside
            id="admin-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="mobile-menu-panel relative flex h-full w-72 max-w-[calc(100vw-2rem)] flex-col border-r border-slate-100 bg-white shadow-xl"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary font-bold text-white">AI</span>
                <span className="truncate font-bold text-lg text-navy">AI Explorer <span className="text-xs font-medium text-slate-400">ADMIN</span></span>
              </Link>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close admin menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
              <NavigationLinks onNavigate={() => setMobileOpen(false)} />
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
