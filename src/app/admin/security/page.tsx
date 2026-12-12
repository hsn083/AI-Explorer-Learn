"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AdminSecurityPage() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.newPassword !== form.confirm) return toast.error("Passwords do not match.");
    if (form.newPassword.length < 6) return toast.error("New password must be at least 6 characters.");
    setSaving(true);
    try {
      const response = await apiFetch("/api/auth/change-password?portal=admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not change password.");
      toast.success("Admin password changed.");
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change password.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-bold text-text">Account Security</h1>
      <form onSubmit={save} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <Input label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required />
        <Input label="New password" type="password" minLength={6} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
        <Input label="Confirm new password" type="password" minLength={6} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
        <Button type="submit" disabled={saving}>{saving ? "Changing..." : "Change password"}</Button>
      </form>
    </div>
  );
}
