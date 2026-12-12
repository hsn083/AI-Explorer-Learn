"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await readApiResponse(res);
      if (res.ok) setSent(true);
      else toast.error(data.error || "Something went wrong");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 md:p-12">
        <h2 className="text-2xl font-bold text-text text-center mb-2">Forgot Password</h2>
        {sent ? (
          <p className="text-center text-slate-600 text-sm mt-4">
            If an account exists for <strong>{email}</strong>, a reset link has been sent. Check your inbox.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-5 mt-6">
            <Input label="Email Address" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            <Button type="submit" fullWidth className="py-3 h-auto" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        )}
        <p className="mt-8 text-center text-sm">
          <Link href="/login" className="text-primary font-semibold hover:underline">Back to sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
