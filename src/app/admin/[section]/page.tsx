"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { notFound, useParams } from "next/navigation";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

const editableResources: Record<string, string> = {
  categories: "categories", affiliates: "affiliates", commissions: "commissions",
  wallets: "wallets", withdrawals: "withdrawals", students: "students", instructors: "instructors",
};

export default function AdminSectionPage() {
  const params = useParams<{ section: string }>();
  const sectionKey = params.section;
  const section = ADMIN_SECTIONS.find((item) => item.slug === sectionKey);
  const resource = editableResources[sectionKey];
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = async () => {
    if (!resource) return setLoading(false);
    setLoading(true);
    try {
      const response = await apiFetch(`/api/admin/resources/${resource}?search=${encodeURIComponent(search)}&limit=100`);
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load records.");
      setItems(data.items || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [resource]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveDraft = async (event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!resource) return;
    try {
      const payload = { ...draft };
      if (resource === "students" && !String(payload.password || "").trim()) {
        delete payload.password;
      }
      const response = await apiFetch(editingId ? `/api/admin/resources/${resource}/${editingId}` : `/api/admin/resources/${resource}`, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save record.");
      toast.success(editingId ? "Record updated." : "Record created.");
      setDraft({});
      setShowForm(false);
      setEditingId(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save record.");
    }
  };

  const startEdit = (item: Record<string, any>) => {
    setEditingId(item._id);
    setDraft({
      name: item.name || "",
      email: item.email || "",
      phone: item.phone || "",
      profileImage: item.profileImage || "",
      biography: item.biography || "",
      expertise: Array.isArray(item.expertise) ? item.expertise.join(", ") : item.expertise || "",
      certificates: Array.isArray(item.certificates) ? item.certificates.join("\n") : item.certificates || "",
      certificateImages: Array.isArray(item.certificateImages) ? item.certificateImages : [],
      qualifications: Array.isArray(item.qualifications) ? item.qualifications.join("\n") : item.qualifications || (Array.isArray(item.certificates) ? item.certificates.join("\n") : item.certificates || ""),
      isActive: item.isActive !== false,
      password: "",
    });
    setShowForm(true);
  };

  const update = async (id: string, patch: Record<string, any>) => {
    try {
      const response = await apiFetch(`/api/admin/resources/${resource}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not update.");
      toast.success("Updated.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update.");
    }
  };

  const remove = async (id: string) => {
    const confirmation = resource === "students"
      ? "Delete this student account? They will no longer be able to log in, their account profile will be anonymized, and order/financial history will be retained."
      : "Delete this record?";
    if (!window.confirm(confirmation)) return;
    try {
      const response = await apiFetch(`/api/admin/resources/${resource}/${id}`, { method: "DELETE" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete.");
      toast.success("Deleted.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete.");
    }
  };

  if (!section) notFound();
  if (sectionKey === "payments") return null;

  const createAllowed = ["categories","instructors"].includes(sectionKey);
  const field = (key: string, label: string, type = "text", required = false) => (
    <label className="block text-sm font-medium text-slate-700">{label}
      {required && <span className="text-red-600" aria-hidden="true">*</span>}
      <input type={type} required={required} value={draft[key] ?? ""} onChange={(e) => setDraft((current) => ({ ...current, [key]: type === "number" ? Number(e.target.value) : e.target.value }))} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2" />
    </label>
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-sm font-medium text-primary">Platform management</p><h1 className="mt-1 text-3xl font-bold text-text">{section.title}</h1><p className="mt-2 text-sm text-slate-500">{section.description}</p></div>
        {createAllowed && <Button onClick={() => {
          if (showForm) {
            setShowForm(false);
            setEditingId(null);
            setDraft({});
          } else {
            setShowForm(true);
          }
        }}>{showForm ? "Cancel" : "Create new"}</Button>}
      </div>
      {showForm && (
        <form onSubmit={saveDraft} className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          {sectionKey === "categories" && <>{field("name","Category name","text",true)}{field("description","Description")}{field("sortOrder","Display order","number")}<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.isActive !== false} onChange={(e) => setDraft((c) => ({ ...c, isActive: e.target.checked }))}/>Enabled</label></>}
          {sectionKey === "students" && <>{field("name","Full name","text",true)}{field("email","Email","email",true)}{field("phone","Phone","tel")}<label className="block text-sm font-medium text-slate-700">New password (leave blank to keep current)
            <input type="password" autoComplete="new-password" minLength={6} maxLength={128} value={draft.password || ""} onChange={(e) => setDraft((current) => ({ ...current, password: e.target.value }))} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2" />
          </label></>}
          {sectionKey === "instructors" && <>{field("name","Full name","text",true)}{field("email","Email","email",true)}{field("phone","Phone","tel")}{!editingId && field("password","Temporary password","password")}<ImageUploadField label="Instructor profile image" folder="instructors" value={draft.profileImage || ""} onChange={(value) => setDraft((current) => ({ ...current, profileImage: value }))} />{field("biography","Biography")}{field("expertise","Expertise (comma-separated)")}<label className="grid gap-1 text-sm font-medium text-slate-700">Qualifications (one per line)<textarea value={draft.qualifications || ""} onChange={(e) => setDraft((current) => ({ ...current, qualifications: e.target.value }))} rows={4} className="rounded-xl border border-slate-200 px-3 py-2" /></label><div className="sm:col-span-2"><p className="mb-2 text-sm font-medium text-slate-700">Certificate / achievement images</p>{(draft.certificateImages || []).map((url: string, index: number) => <div key={`${url}-${index}`} className="mb-3 flex items-center gap-3"><img src={url} alt={`Certificate ${index + 1}`} className="h-20 w-28 rounded-lg border border-slate-200 object-cover" /><button type="button" onClick={() => setDraft((current) => ({ ...current, certificateImages: (current.certificateImages || []).filter((_: string, itemIndex: number) => itemIndex !== index) }))} className="text-xs font-medium text-red-600 hover:underline">Remove</button></div>)}<ImageUploadField label="Add certificate image" folder="instructors" value="" onChange={(url) => { if (url) setDraft((current) => ({ ...current, certificateImages: [...(current.certificateImages || []), url] })); }} /></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.isActive !== false} onChange={(e) => setDraft((c) => ({ ...c, isActive: e.target.checked }))}/>Active</label></>}
          <div className="sm:col-span-2"><Button type="submit">{editingId ? `Update ${sectionKey === "students" ? "student" : "instructor"}` : "Save record"}</Button></div>
        </form>
      )}
      {resource && (
        <div className="mt-6 flex gap-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Search records" className="w-full max-w-sm rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <Button variant="outline" onClick={load}>Search</Button>
        </div>
      )}
      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading...</p> : !resource ? (
          <p className="p-6 text-sm text-slate-600">This report or workflow must be opened from its dedicated admin section.</p>
        ) : items.length === 0 ? <p className="p-6 text-sm text-slate-500">No records found.</p> : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
              <tr>{["Name / reference","Status","Details","Actions"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item._id} className="align-top">
                  <td className="px-4 py-3 font-medium text-slate-800">{item.name || item.title || item.code || item.subject || item.orderNumber || item._id}</td>
                  <td className="px-4 py-3 text-slate-600">{item.status || (item.isActive === false ? "Inactive" : item.isPublished === false ? "Draft" : "Active")}</td>
                  <td className="max-w-md px-4 py-3 text-slate-600">{item.deletedCourseSnapshot?.title || item.email || item.description || item.message || item.transactionReference || item.amount || item.commissionAmount || "-"}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {sectionKey === "students" || sectionKey === "instructors" ? (
                        <button onClick={() => update(item._id, { isSuspended: !item.isSuspended })} className="text-primary hover:underline">{item.isSuspended ? "Activate" : "Suspend"}</button>
                      ) : sectionKey === "withdrawals" ? (
                        <select value={item.status || "pending"} onChange={(e) => update(item._id, { status: e.target.value, processedBy: undefined })} className="rounded border border-slate-200 px-2 py-1"><option>pending</option><option>processing</option><option>approved</option><option>paid</option><option>rejected</option></select>
                      ) : null}
                      {(sectionKey === "students" || sectionKey === "instructors") && <button onClick={() => startEdit(item)} className="text-primary hover:underline">Edit details</button>}
                      {sectionKey === "students" && <button onClick={() => remove(item._id)} className="text-red-600 hover:underline">Delete account</button>}
                      {createAllowed && <button onClick={() => remove(item._id)} className="text-red-600 hover:underline">Delete</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
