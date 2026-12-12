"use client";

import { apiFetch } from "@/lib/api-response";

import { useState } from "react";
import { toast } from "react-hot-toast";

export function SignOutButton({ portal }: { portal: "admin" | "instructor" }) {
  const [loading, setLoading] = useState(false);

  const signOut = async () => {
    setLoading(true);
    try {
      const response = await apiFetch(`/api/auth/logout?portal=${portal}`, { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out");
      window.location.assign(`/login?portal=${portal}`);
    } catch (error) {
      console.error("Sign-out failed:", error);
      toast.error("Could not sign out. Please try again.");
      setLoading(false);
    }
  };

  return (
    <button type="button" onClick={signOut} disabled={loading} className="text-sm font-medium text-slate-600 hover:text-primary disabled:opacity-50">
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
