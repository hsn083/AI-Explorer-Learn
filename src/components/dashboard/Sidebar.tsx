"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { notifyAuthStateChanged } from "@/lib/auth-events";
import {
  LayoutDashboard,
  Play,
  GraduationCap,
  UserCircle,
  CreditCard,
  Link as LinkIcon,
  LogOut,
  X,
  ShieldAlert,
  Award,
  Receipt,
  HelpCircle,
} from "lucide-react";

const navItems = [
  { name: "Overview", path: "", icon: LayoutDashboard },
  { name: "My Courses", path: "/my-courses", icon: Play },
  { name: "My Packages", path: "/my-packages", icon: GraduationCap },
  { name: "My Orders", path: "/orders", icon: Receipt },
  { name: "Browse Courses", href: "/courses", icon: Play },
  { name: "Learning Progress", path: "/progress", icon: GraduationCap },
  { name: "Certificates", path: "/certificates", icon: Award },
  { name: "Affiliate Dashboard", path: "/affiliate", icon: LinkIcon },
  { name: "Wallet", path: "/wallet", icon: CreditCard },
  { name: "Transactions", path: "/transactions", icon: Receipt },
  { name: "Profile Settings", path: "/profile", icon: UserCircle },
  { name: "Account Security", path: "/security", icon: ShieldAlert },
  { name: "Support Tickets", path: "/support", icon: HelpCircle },
  { name: "Logout", href: "/api/auth/logout", icon: LogOut },
];

export function Sidebar({
  mobileMenuOpen,
  onMobileClose,
}: {
  mobileMenuOpen: boolean;
  onMobileClose: () => void;
}) {
  const pathname = usePathname();
  const [basePath, setBasePath] = useState("/student");
  const portal = pathname.startsWith("/dashboard") ? "affiliate" : "student";

  useEffect(() => {
    apiFetch(`/api/auth/me?portal=${portal}`)
      .then((response) => (response.ok ? readApiResponse(response) : null))
      .then((data) => {
        if (data?.user?.role === "affiliate") setBasePath("/dashboard");
      })
      .catch((error) => console.error("Could not load dashboard role:", error));
  }, [portal]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onMobileClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen, onMobileClose]);

  const renderLinks = () => navItems.map((item) => {
    const href = item.href || `${basePath}${item.path || ""}`;
    const isExternal = href.startsWith("/api");
    return (
      <div key={item.name} className="px-2">
        {isExternal ? (
          <button
            type="button"
            onClick={() => {
              onMobileClose();
              apiFetch(`/api/auth/logout?portal=${portal}`, { method: "POST" }).then((response) => {
                if (!response.ok) throw new Error("Logout failed");
                notifyAuthStateChanged();
                window.location.href = `/login?portal=${portal}`;
              }).catch((error) => {
                console.error("Logout failed:", error);
                toast.error("Could not log out. Please try again.");
              });
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-red-600"
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.name}
          </button>
        ) : (
          <Link
            href={href}
            onClick={onMobileClose}
            className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              pathname === href
                ? "bg-primary/10 text-primary"
                : "text-slate-600 hover:bg-slate-100 hover:text-primary"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="min-w-0 break-words">{item.name}</span>
          </Link>
        )}
      </div>
    );
  });

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-slate-100 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-100 bg-slate-50 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-bold text-white">
              AI
            </div>
            <span className="font-bold text-xl text-navy">AI Explorer</span>
          </div>
        </div>
        <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto py-6">
          <div className="space-y-1 px-4">{renderLinks()}</div>
        </nav>
      </aside>
      {mobileMenuOpen && (
        <div id="dashboard-mobile-navigation" className="mobile-menu-overlay fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close dashboard menu"
            onClick={onMobileClose}
            className="absolute inset-0 bg-slate-950/50"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="mobile-menu-panel relative flex h-full w-72 max-w-[calc(100vw-2rem)] flex-col border-r border-slate-100 bg-white shadow-xl"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50 px-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-bold text-white">AI</div>
                <span className="font-bold text-lg text-navy">AI Explorer</span>
              </div>
              <button type="button" onClick={onMobileClose} aria-label="Close dashboard menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto py-4">
              <div className="space-y-1 px-3">{renderLinks()}</div>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}