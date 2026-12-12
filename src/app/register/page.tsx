"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { getPostLoginPath } from "@/lib/role-routing";
import { notifyAuthStateChanged } from "@/lib/auth-events";

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    referralCode: "",
    terms: false,
  });

  // Pre-fill the referral code from ?ref=CODE
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    const next = params.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
      setNextPath(next);
    }
    if (ref) setFormData((f) => ({ ...f, referralCode: ref.toUpperCase() }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.terms) {
      toast.error("Please accept the Terms & Conditions");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await readApiResponse(res);
      if (res.ok) {
        notifyAuthStateChanged();
        toast.success("Account created! Please check your email to verify.");
        window.location.href = getPostLoginPath(nextPath, "student");
      } else {
        if (res.status === 409 && nextPath) {
          window.location.href = `/login?portal=student&next=${encodeURIComponent(nextPath)}`;
          return;
        }
        toast.error(data.error || "Registration failed");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 md:p-12">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">
            AI
          </div>
          <h2 className="text-2xl font-bold text-text">Create Account</h2>
          <p className="text-slate-600 text-sm">Join AI Explorer and start learning today</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={formData.name}
            minLength={2}
            maxLength={120}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="you@example.com"
            value={formData.email}
            autoComplete="email"
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />
          <Input
            label="Phone Number"
            placeholder="+92 300 0000000"
            value={formData.phone}
            type="tel"
            pattern="[+0-9() .-]{7,30}"
            title="Enter a valid phone number or leave this optional field blank."
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={formData.password}
            minLength={6}
            autoComplete="new-password"
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            placeholder="••••••••"
            value={formData.confirmPassword}
            minLength={6}
            autoComplete="new-password"
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
            required
          />
          <Input
            label="Referral Code (Optional)"
            placeholder="ABC12345"
            value={formData.referralCode}
            onChange={(e) => setFormData({ ...formData, referralCode: e.target.value })}
          />
          <div className="flex items-start gap-2">
            <input
              type="checkbox"
              required
              checked={formData.terms}
              onChange={(e) =>
                setFormData({ ...formData, terms: e.target.checked })
              }
              className="mt-0.5 rounded border-slate-300 text-primary focus:ring-primary"
            />
            <label className="text-sm text-slate-600 leading-relaxed cursor-pointer">
              I agree to the{" "}
              <Link href="/terms" className="text-primary font-medium hover:underline">
                Terms & Conditions
              </Link>
              and{" "}
              <Link href="/privacy" className="text-primary font-medium hover:underline">
                Privacy Policy
              </Link>
                <span className="ml-1 text-red-600" aria-hidden="true">*</span>
            </label>
          </div>
          <Button type="submit" fullWidth className="py-3 h-auto" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href={nextPath ? `/login?portal=student&next=${encodeURIComponent(nextPath)}` : "/login"}
            className="text-primary font-semibold hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}