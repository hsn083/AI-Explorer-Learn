"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

export default function ProfilePage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", profileImage: "" });
  const [saving, setSaving] = useState(false);
  const portal = usePathname().startsWith("/dashboard") ? "affiliate" : "student";

  useEffect(() => {
    apiFetch(`/api/auth/me?portal=${portal}`)
      .then(async (response) => {
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.error || "Could not load profile.");
        if (data.user) setForm({ name: data.user.name || "", email: data.user.email || "", phone: data.user.phone || "", profileImage: data.user.profileImage || "" });
      })
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not load profile."));
  }, [portal]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch(`/api/auth/profile?portal=${portal}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, phone: form.phone, profileImage: form.profileImage }),
      });
      const d = await readApiResponse(res);
      if (!res.ok) throw new Error(d.error || "Could not update profile.");
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-text mb-6">Profile Settings</h1>
      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-5">
        <Input label="Full Name" value={form.name} minLength={2} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Input label="Email" value={form.email} disabled />
        <Input label="Phone" type="tel" pattern="[+0-9() .-]{7,30}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <ImageUploadField label="Profile picture" folder="profiles" value={form.profileImage} onChange={(value) => setForm({ ...form, profileImage: value })} />
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
      </form>
    </div>
  );
}
