"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function SecurityPage() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const portal = usePathname().startsWith("/dashboard") ? "affiliate" : "student";

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return toast.error("Passwords do not match");
    setSaving(true);
    try {
      const res = await apiFetch(`/api/auth/change-password?portal=${portal}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      const d = await readApiResponse(res);
      if (res.ok) {
        toast.success("Password changed");
        setForm({ currentPassword: "", newPassword: "", confirm: "" });
      } else {
        toast.error(d.error || "Could not change password");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-text mb-6">Account Security</h1>
      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-5">
        <Input label="Current Password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required />
        <Input label="New Password" type="password" minLength={6} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
        <Input label="Confirm New Password" type="password" minLength={6} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Change Password"}</Button>
      </form>
    </div>
  );
}
