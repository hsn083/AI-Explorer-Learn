"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ChevronDown, GraduationCap, LogOut, Menu, UserCircle, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { notifyAuthStateChanged, AUTH_STATE_CHANGED_EVENT } from "@/lib/auth-events";

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "Courses", href: "/courses" },
  { name: "Packages", href: "/packages" },
  { name: "About", href: "/about" },
  { name: "Instructors", href: "/instructors" },
  { name: "Affiliate", href: "/affiliate" },
  { name: "Contact", href: "/contact" },
];

interface StudentSession {
  name: string;
  email: string;
}

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [student, setStudent] = useState<StudentSession | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  const refreshSession = useCallback(async () => {
    try {
      const response = await apiFetch("/api/auth/me?portal=student", {
        cache: "no-store",
      });
      if (!response.ok) {
        setStudent(null);
        return;
      }

      const data = await readApiResponse(response);
      setStudent(data.user?.role === "student" ? data.user : null);
    } catch (error) {
      console.error("Could not load student navbar session:", error);
      setStudent(null);
    } finally {
      setSessionLoaded(true);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleAuthStateChange = () => {
      void refreshSession();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void refreshSession();
    };

    window.addEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthStateChange);
    window.addEventListener("focus", handleAuthStateChange);
    window.addEventListener("pageshow", handleAuthStateChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthStateChange);
      window.removeEventListener("focus", handleAuthStateChange);
      window.removeEventListener("pageshow", handleAuthStateChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshSession]);

  useEffect(() => {
    void refreshSession();
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname, refreshSession]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const logout = async () => {
    try {
      const response = await apiFetch("/api/auth/logout?portal=student", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not log out");
      setStudent(null);
      setAccountMenuOpen(false);
      setMobileMenuOpen(false);
      notifyAuthStateChanged();
      toast.success("You have been logged out.");
    } catch (error) {
      console.error("Student logout failed:", error);
      toast.error("Could not log out. Please try again.");
    }
  };

  const accountLinks = (
    <>
      <Link
        href="/student/profile"
        onClick={() => setAccountMenuOpen(false)}
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
      >
        <UserCircle className="h-4 w-4" />
        Profile settings
      </Link>
      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </>
  );

  return (
    <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between sm:h-28 lg:h-20">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <GraduationCap className="h-9 w-9 shrink-0 text-[#1261F5] max-sm:h-11 max-sm:w-11 sm:h-14 sm:w-14 lg:h-9 lg:w-9" strokeWidth={2.2} aria-hidden="true" />
            <span className="whitespace-nowrap text-xl font-bold tracking-tight max-sm:text-2xl sm:text-4xl lg:text-xl">
              <span className="text-[#071B49]">AI</span>{" "}
              <span className="text-[#1261F5]">Explorer</span>
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="text-sm font-medium text-slate-600 hover:text-primary transition-colors"
              >
                {link.name}
              </Link>
            ))}
            {sessionLoaded && (student ? (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/student">Student Dashboard</Link>
                </Button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((open) => !open)}
                    aria-expanded={accountMenuOpen}
                    className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                      {student.name?.charAt(0).toUpperCase() || "S"}
                    </span>
                    <span className="max-w-32 truncate">{student.name}</span>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  {accountMenuOpen && (
                    <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-slate-100 bg-white p-2 shadow-lg">
                      <p className="truncate px-3 py-2 text-xs text-slate-500">{student.email}</p>
                      {accountLinks}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Get Started</Link>
                </Button>
              </>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-8 lg:hidden">
            {sessionLoaded && (
              <Button
                size="sm"
                asChild
                className="h-10 rounded-full px-3 text-sm sm:h-16 sm:px-8 sm:text-xl lg:h-9 lg:px-3 lg:text-sm max-[379px]:w-10 max-[379px]:px-0"
              >
                <Link
                  href={student ? "/student" : "/login"}
                  aria-label={student ? "Open student dashboard" : "Log in"}
                >
                  <UserCircle className="h-4 w-4 shrink-0 sm:h-6 sm:w-6 lg:h-4 lg:w-4" aria-hidden="true" />
                  <span className="max-[379px]:sr-only">{student ? "Dashboard" : "Login"}</span>
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-menu"
              className="h-10 w-10 sm:h-14 sm:w-14 lg:h-10 lg:w-10"
            >
              <Menu className="h-5 w-5 sm:h-8 sm:w-8 lg:h-5 lg:w-5" />
            </Button>
          </div>
        </div>
      </div>

      {mounted && mobileMenuOpen && createPortal(
        <div className="mobile-menu-overlay fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/50"
          />
          <aside
            id="public-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="mobile-menu-panel relative flex h-full w-72 max-w-[calc(100vw-2rem)] flex-col overflow-y-auto bg-white p-4 shadow-2xl sm:w-80 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2">
                <GraduationCap className="h-8 w-8 text-primary" aria-hidden="true" />
                <span className="font-bold text-lg text-navy">AI Explorer</span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            <nav aria-label="Mobile navigation" className="mt-4 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-lg font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-primary"
              >
                {link.name}
              </Link>
            ))}
            </nav>
            <div className="mt-5 space-y-3 border-t border-slate-200 pt-5">
              {sessionLoaded && (student ? (
                <>
                  <Button fullWidth asChild>
                    <Link href="/student" onClick={() => setMobileMenuOpen(false)}>
                      Student Dashboard
                    </Link>
                  </Button>
                  <div className="rounded-xl border border-slate-100 bg-white p-3">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-900">
                      <UserCircle className="h-5 w-5" />
                      <span className="truncate">{student.name}</span>
                    </div>
                    <p className="mb-3 truncate text-xs text-slate-500">{student.email}</p>
                    {accountLinks}
                  </div>
                </>
              ) : (
                <>
                  <Button variant="outline" fullWidth asChild>
                    <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                      Login
                    </Link>
                  </Button>
                  <Button fullWidth asChild>
                    <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                      Get Started
                    </Link>
                  </Button>
                </>
              ))}
            </div>
          </aside>
        </div>,
        document.body
      )}
    </nav>
  );
}