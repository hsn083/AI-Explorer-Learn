"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

export default function AdminProfilePage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", profileImage: "" });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    apiFetch("/api/auth/me?portal=admin").then(async (response) => {
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load profile.");
      if (data.user) setForm({
        name: data.user.name || "", email: data.user.email || "", phone: data.user.phone || "", profileImage: data.user.profileImage || "",
      });
    }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not load profile."));
  }, []);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await apiFetch("/api/auth/profile?portal=admin", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.name, phone: form.phone, profileImage: form.profileImage }) });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not update profile.");
      toast.success("Admin profile updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update profile.");
    } finally { setSaving(false); }
  };
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl font-bold text-text">Admin Profile</h1>
      <form onSubmit={save} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <Input label="Full name" minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Input label="Email" value={form.email} disabled />
        <Input label="Phone" type="tel" pattern="[+0-9() .-]{7,30}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <ImageUploadField label="Profile picture" folder="profiles" value={form.profileImage} onChange={(value) => setForm({ ...form, profileImage: value })} />
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</Button>
      </form>
    </div>
  );
}
