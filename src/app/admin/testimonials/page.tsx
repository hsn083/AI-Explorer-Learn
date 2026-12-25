"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { Button } from "@/components/ui/button";

interface Testimonial {
  _id: string;
  name: string;
  designation?: string;
  quote: string;
  rating: number;
  mediaType: "image" | "video";
  mediaUrl: string;
  isPublished: boolean;
  order: number;
}

interface TestimonialForm {
  name: string;
  designation: string;
  quote: string;
  rating: string;
  mediaType: "image" | "video";
  mediaUrl: string;
  isPublished: boolean;
  order: string;
}

const emptyForm: TestimonialForm = {
  name: "",
  designation: "",
  quote: "",
  rating: "5",
  mediaType: "image",
  mediaUrl: "",
  isPublished: false,
  order: "0",
};

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [form, setForm] = useState<TestimonialForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/admin/testimonials");
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load testimonials.");
      setItems(data.items || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load testimonials.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const edit = (item: Testimonial) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      designation: item.designation || "",
      quote: item.quote,
      rating: String(item.rating),
      mediaType: item.mediaType,
      mediaUrl: item.mediaUrl,
      isPublished: item.isPublished,
      order: String(item.order),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        rating: Number(form.rating),
        order: Number(form.order),
        designation: form.designation.trim() || undefined,
      };
      const response = await apiFetch(
        editingId ? `/api/admin/testimonials/${editingId}` : "/api/admin/testimonials",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save testimonial.");
      toast.success(editingId ? "Testimonial updated." : "Testimonial added.");
      setEditingId("");
      setForm(emptyForm);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save testimonial.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Testimonial) => {
    if (!window.confirm(`Delete the review from ${item.name}?`)) return;
    try {
      const response = await apiFetch(`/api/admin/testimonials/${item._id}`, { method: "DELETE" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete testimonial.");
      toast.success("Testimonial deleted.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete testimonial.");
    }
  };

  const set = <K extends keyof TestimonialForm>(key: K, value: TestimonialForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-text">Reviews & Testimonials</h1>
      <p className="mt-1 text-sm text-slate-500">Add learner reviews with a photo or video and choose which ones appear on the homepage.</p>

      <form onSubmit={save} className="mt-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">{editingId ? "Edit review" : "Add a review"}</h2>
          {editingId && <Button type="button" size="sm" variant="outline" onClick={() => { setEditingId(""); setForm(emptyForm); }}>Cancel edit</Button>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Reviewer name" value={form.name} onChange={(value) => set("name", value)} required maxLength={120} />
          <Field label="Course or designation (optional)" value={form.designation} onChange={(value) => set("designation", value)} maxLength={120} />
          <Field label="Rating" value={form.rating} onChange={(value) => set("rating", value)} type="number" required min={1} max={5} />
          <Field label="Display order" value={form.order} onChange={(value) => set("order", value)} type="number" min={0} max={10000} />
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Review
            <textarea required minLength={3} maxLength={2000} rows={4} value={form.quote} onChange={(event) => set("quote", event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2" />
          </label>
          <label className="grid content-start gap-1 text-sm font-medium text-slate-700">
            Review media
            <select value={form.mediaType} onChange={(event) => { set("mediaType", event.target.value as TestimonialForm["mediaType"]); set("mediaUrl", ""); }} className="rounded-xl border border-slate-200 px-3 py-2">
              <option value="image">Photo</option>
              <option value="video">Video</option>
            </select>
            <span className="text-xs font-normal text-slate-500">{form.mediaType === "image" ? "Upload a JPG, PNG, or WEBP image (max 5 MB)." : "Paste an HTTPS YouTube, MP4, WebM, or OGG video URL."}</span>
          </label>
          {form.mediaType === "image" ? (
            <ImageUploadField label="Review photo" folder="testimonials" value={form.mediaUrl} onChange={(value) => set("mediaUrl", value)} />
          ) : (
            <Field label="Video URL" value={form.mediaUrl} onChange={(value) => set("mediaUrl", value)} type="url" required maxLength={2000} placeholder="https://youtu.be/... or https://.../review.mp4" />
          )}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isPublished} onChange={(event) => set("isPublished", event.target.checked)} />
          Show on homepage
        </label>
        <Button type="submit" className="mt-5" disabled={saving || !form.mediaUrl}>{saving ? "Saving..." : editingId ? "Save review" : "Add review"}</Button>
      </form>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-text">Reviews {loading ? "" : `(${items.length})`}</h2>
        <div className="mt-3 space-y-3">
          {items.map((item) => (
            <article key={item._id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 bg-white p-4">
              <div className="flex min-w-0 items-center gap-3">
                {item.mediaType === "image" ? (
                  <img src={item.mediaUrl} alt="" className="h-16 w-24 shrink-0 rounded-lg bg-slate-100 object-cover" />
                ) : (
                  <span className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs text-slate-500">Video review</span>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-text">{item.name} · {item.rating}/5</p>
                  <p className="text-xs text-slate-500">{item.designation || item.mediaType} · Order {item.order} · {item.isPublished ? "Published" : "Draft"}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.quote}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="outline" onClick={() => edit(item)}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => remove(item)}>Delete</Button>
              </div>
            </article>
          ))}
          {!loading && items.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No reviews have been added.</p>}
        </div>
      </section>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", required = false, ...constraints
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <label className="grid content-start gap-1 text-sm font-medium text-slate-700">
      {label}
      <input type={type} required={required} {...constraints} value={value} onChange={(event) => onChange(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2" />
    </label>
  );
}
