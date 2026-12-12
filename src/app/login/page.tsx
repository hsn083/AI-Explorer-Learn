"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { notifyAuthStateChanged } from "@/lib/auth-events";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  getLoginPortal,
  getPostLoginPath,
  isLoginPortal,
  isUserRole,
  type LoginPortal,
} from "@/lib/role-routing";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [portal, setPortal] = useState<LoginPortal | null>(null);
  const [registerHref, setRegisterHref] = useState("/register");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    const queryPortal = params.get("portal");
    if (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
      setRegisterHref(`/register?next=${encodeURIComponent(next)}`);
    }
    setPortal(
      isLoginPortal(queryPortal)
        ? queryPortal
        : getLoginPortal(window.location.pathname) || getLoginPortal(next || "")
    );
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next");
      const queryPortal = params.get("portal");
      const requestedPortal = isLoginPortal(queryPortal)
        ? queryPortal
        : getLoginPortal(window.location.pathname) || getLoginPortal(next || "");
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, portal: requestedPortal || undefined }),
      });
      const data = await readApiResponse(res);
      if (res.ok) {
        if (!isUserRole(data.user?.role)) {
          throw new Error("Your account has an unsupported role. Please contact support.");
        }
        notifyAuthStateChanged();
        toast.success("Welcome back!");
        window.location.href = getPostLoginPath(next, data.user.role);
      } else {
        toast.error(data.error || "Login failed");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 md:p-12">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">AI</div>
          <h2 className="text-2xl font-bold text-text">
            {portal ? `${portal.replace("_", " ")} portal login` : "Welcome Back"}
          </h2>
          <p className="text-slate-600 text-sm">
            {portal
              ? `Sign in with an account authorized for the ${portal} portal`
              : "Sign in to your AI Explorer account"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Email Address" type="email" autoComplete="email" placeholder="you@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
          <Input label="Password" type="password" autoComplete="current-password" placeholder="••••••••" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
          <div className="text-right text-sm">
            <Link href="/forgot-password" className="text-primary font-medium hover:underline">Forgot password?</Link>
          </div>
          <Button type="submit" fullWidth className="py-3 h-auto" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-slate-600">
          Don't have an account?{" "}
          <Link href={registerHref} className="text-primary font-semibold hover:underline">Create an account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
