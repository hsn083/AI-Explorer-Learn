"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";

export default function VerifyEmailPage() {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setState("error");
      setMessage("Verification link is invalid.");
      return;
    }
    apiFetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        const d = await readApiResponse(r);
        setState(r.ok ? "ok" : "error");
        setMessage(d.message || d.error || "");
      })
      .catch(() => {
        setState("error");
        setMessage("Something went wrong.");
      });
  }, []);

  return (
    <AuthLayout>
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 md:p-12 text-center">
        <div className="text-5xl mb-4">{state === "loading" ? "⏳" : state === "ok" ? "✅" : "⚠️"}</div>
        <h2 className="text-2xl font-bold text-text mb-2">
          {state === "loading" ? "Verifying..." : state === "ok" ? "Email Verified" : "Verification Failed"}
        </h2>
        <p className="text-slate-600 text-sm mb-6">{message}</p>
        <Link href="/student" className="text-primary font-semibold hover:underline">Go to dashboard</Link>
      </div>
    </AuthLayout>
  );
}
