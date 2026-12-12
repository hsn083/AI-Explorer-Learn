"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

interface PackageItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  image: string;
  price: number;
  discountedPrice?: number;
  currency: string;
  includedCourses: string[];
  features: string[];
  accessDuration: string;
  affiliateEligible: boolean;
  affiliateCommissionRate?: number;
  isPublished: boolean;
  isFeatured: boolean;
}

interface CourseOption {
  title: string;
  slug: string;
  isPublished: boolean;
  isArchived?: boolean;
}

interface PackageForm {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  image: string;
  price: string;
  discountedPrice: string;
  includedCourses: string[];
  features: string;
  accessDuration: string;
  affiliateEligible: boolean;
  affiliateCommissionRate: string;
  isPublished: boolean;
  isFeatured: boolean;
}

const emptyForm: PackageForm = {
  name: "", slug: "", description: "", shortDescription: "", image: "", price: "", discountedPrice: "",
  includedCourses: [], features: "", accessDuration: "Lifetime", affiliateEligible: false,
  affiliateCommissionRate: "", isPublished: false, isFeatured: false,
};

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [form, setForm] = useState<PackageForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/admin/packages");
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load packages.");
      setPackages(data.packages || []);
      setCourses(data.courses || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load packages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const edit = (pkg: PackageItem) => {
    setEditingId(pkg._id);
    setForm({
      name: pkg.name, slug: pkg.slug, description: pkg.description, shortDescription: pkg.shortDescription,
      image: pkg.image, price: String(pkg.price), discountedPrice: pkg.discountedPrice == null ? "" : String(pkg.discountedPrice),
      includedCourses: pkg.includedCourses || [], features: (pkg.features || []).join("\n"),
      accessDuration: pkg.accessDuration || "Lifetime", affiliateEligible: pkg.affiliateEligible,
      affiliateCommissionRate: pkg.affiliateCommissionRate == null ? "" : String(pkg.affiliateCommissionRate),
      isPublished: pkg.isPublished, isFeatured: pkg.isFeatured,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discountedPrice: form.discountedPrice ? Number(form.discountedPrice) : undefined,
        currency: "PKR",
        features: form.features.split("\n").map((value) => value.trim()).filter(Boolean),
        affiliateCommissionRate: form.affiliateCommissionRate ? Number(form.affiliateCommissionRate) : undefined,
      };
      const response = await apiFetch(editingId ? `/api/admin/packages/${editingId}` : "/api/admin/packages", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save package.");
      toast.success(editingId ? "Package updated." : "Package created.");
      setEditingId("");
      setForm(emptyForm);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save package.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (pkg: PackageItem) => {
    if (!window.confirm(`Delete "${pkg.name}"? Packages with purchase history must be unpublished instead.`)) return;
    try {
      const response = await apiFetch(`/api/admin/packages/${pkg._id}`, { method: "DELETE" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete package.");
      toast.success("Package deleted.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete package.");
    }
  };

  const set = <K extends keyof PackageForm>(key: K, value: PackageForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-text">Packages Management</h1>
      <p className="mt-1 text-sm text-slate-500">Configure bundle prices, included courses, and publication status.</p>
      <form onSubmit={save} className="mt-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">{editingId ? "Edit Package" : "Create Package"}</h2>
          {editingId && <Button type="button" size="sm" variant="outline" onClick={() => { setEditingId(""); setForm(emptyForm); }}>Cancel edit</Button>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Package name" value={form.name} onChange={(value) => set("name", value)} required minLength={2} maxLength={120} />
          <Field label="Slug (lowercase, hyphenated)" value={form.slug} onChange={(value) => set("slug", value)} required minLength={2} maxLength={140} pattern="[a-z0-9-]+" />
          <Field label="Short description" value={form.shortDescription} onChange={(value) => set("shortDescription", value)} required minLength={5} maxLength={300} />
          <ImageUploadField label="Package image" folder="packages" value={form.image} onChange={(value) => set("image", value)} required />
          <Field label="Price (PKR)" type="number" value={form.price} onChange={(value) => set("price", value)} required min="0" step="any" />
          <Field label="Discounted price (optional)" type="number" value={form.discountedPrice} onChange={(value) => set("discountedPrice", value)} />
          <Field label="Access duration" value={form.accessDuration} onChange={(value) => set("accessDuration", value)} required minLength={2} maxLength={100} />
          <Field label="Affiliate commission % (optional)" type="number" value={form.affiliateCommissionRate} onChange={(value) => set("affiliateCommissionRate", value)} />
          <label className="block text-sm font-medium text-text md:col-span-2">Description <span className="text-red-600" aria-hidden="true">*</span>
            <textarea required minLength={10} maxLength={20000} value={form.description} onChange={(event) => set("description", event.target.value)} rows={3} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
          </label>
          <label className="block text-sm font-medium text-text md:col-span-2">Included courses
            <select multiple value={form.includedCourses} onChange={(event) => set("includedCourses", Array.from(event.target.selectedOptions).map((option) => option.value))} className="mt-1 block min-h-36 w-full rounded-xl border border-slate-200 p-3">
              {courses.map((course) => <option key={course.slug} value={course.slug}>{course.title} ({course.slug}){course.isArchived ? " — archived" : course.isPublished ? "" : " — draft"}</option>)}
            </select>
            <span className="mt-1 block text-xs text-slate-500">Use Ctrl/Cmd to select multiple courses. Enrollment after approval includes each selected course.</span>
          </label>
          <label className="block text-sm font-medium text-text md:col-span-2">Package features (one per line)
            <textarea value={form.features} onChange={(event) => set("features", event.target.value)} rows={3} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={(event) => set("isPublished", event.target.checked)} /> Published</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(event) => set("isFeatured", event.target.checked)} /> Featured</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.affiliateEligible} onChange={(event) => set("affiliateEligible", event.target.checked)} /> Affiliate eligible</label>
        </div>
        <Button type="submit" className="mt-5" disabled={saving}>{saving ? "Saving..." : editingId ? "Save Package" : "Create Package"}</Button>
      </form>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-text">Existing packages {loading ? "" : `(${packages.length})`}</h2>
        <div className="mt-3 space-y-3">
          {packages.map((pkg) => (
            <article key={pkg._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-4">
              <div><p className="font-semibold text-text">{pkg.name}</p><p className="text-xs text-slate-500">{pkg.slug} · {pkg.isPublished ? "Published" : "Draft"} · PKR {pkg.discountedPrice ?? pkg.price} · {pkg.includedCourses.length} courses</p></div>
              <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => edit(pkg)}>Edit</Button><Button size="sm" variant="destructive" onClick={() => remove(pkg)}>Delete</Button></div>
            </article>
          ))}
          {!loading && packages.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No packages found.</p>}
        </div>
      </section>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false, ...constraints }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string; max?: string; minLength?: number; maxLength?: number; pattern?: string; step?: string }) {
  return (
    <label className="block text-sm font-medium text-text">
      {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
      <input type={type} required={required} {...constraints} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5" />
    </label>
  );
}
