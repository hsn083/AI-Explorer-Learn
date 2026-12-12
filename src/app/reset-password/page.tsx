"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) return toast.error("Reset link is invalid");
    if (password !== confirm) return toast.error("Passwords do not match");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await readApiResponse(res);
      if (res.ok) {
        toast.success(data.message || "Password reset");
        window.location.href = "/login";
      } else {
        toast.error(data.error || "Reset failed");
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
        <h2 className="text-2xl font-bold text-text text-center mb-6">Set a New Password</h2>
        <form onSubmit={submit} className="space-y-5">
          <Input label="New Password" type="password" minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <Input label="Confirm Password" type="password" minLength={6} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          <Button type="submit" fullWidth className="py-3 h-auto" disabled={loading}>
            {loading ? "Saving..." : "Reset Password"}
          </Button>
        </form>
        <p className="mt-8 text-center text-sm">
          <Link href="/login" className="text-primary font-semibold hover:underline">Back to sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
