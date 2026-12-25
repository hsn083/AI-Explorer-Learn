"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

interface PaymentMethodItem {
  _id: string;
  name: string;
  slug: string;
  accountHolder: string;
  accountNumber: string;
  bankName?: string;
  instructions: string;
  qrCode?: string;
  enabled: boolean;
}

const templates = [
  { name: "Easypaisa", slug: "easypaisa" },
  { name: "JazzCash", slug: "jazzcash" },
  { name: "Bank Transfer", slug: "bank-transfer" },
];

export default function AdminPaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingMethodId, setSavingMethodId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const methodsResponse = await apiFetch("/api/admin/payment-methods");
      const methodsData = await readApiResponse(methodsResponse);
      if (!methodsResponse.ok) throw new Error(methodsData.error || "Could not load payment methods.");
      setMethods(methodsData.methods || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load payment settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateMethod = (id: string, key: keyof PaymentMethodItem, value: string | boolean) => {
    setMethods((current) => current.map((method) =>
      method._id === id ? { ...method, [key]: value } : method
    ));
  };

  const addTemplate = async (template: (typeof templates)[number]) => {
    try {
      const response = await apiFetch("/api/admin/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...template, accountHolder: "", accountNumber: "", instructions: "", enabled: false }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not add payment method.");
      toast.success(`${template.name} added. Add account details before enabling it.`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add payment method.");
    }
  };

  const saveMethod = async (method: PaymentMethodItem) => {
    const { _id, name, slug, accountHolder, accountNumber, bankName, instructions, qrCode, enabled } = method;
    setSavingMethodId(_id);
    try {
      const response = await apiFetch(`/api/admin/payment-methods/${_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, accountHolder, accountNumber, bankName, instructions, qrCode, enabled }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save payment method.");
      toast.success("Payment method saved.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save payment method.");
    } finally {
      setSavingMethodId("");
    }
  };

  const deleteMethod = async (method: PaymentMethodItem) => {
    if (!window.confirm(`Delete ${method.name}? This removes it from checkout; existing order and payment records will remain in history.`)) return;
    try {
      const response = await apiFetch(`/api/admin/payment-methods/${method._id}`, { method: "DELETE" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete payment method.");
      toast.success("Payment method deleted.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete payment method.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold text-text">Payment Methods & Purchase Settings</h1>
      <p className="mt-2 text-sm text-slate-500">Only enabled methods are shown during checkout. Set valid account details before enabling a method.</p>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-text">Manual payment methods</h2>
            <p className="mt-1 text-sm text-slate-500">{loading ? "Loading..." : `${methods.length} configured method${methods.length === 1 ? "" : "s"}`}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {templates.map((template) => (
              <Button key={template.slug} variant="outline" size="sm" onClick={() => addTemplate(template)}>
                Add {template.name}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {methods.map((method) => (
            <article key={method._id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <form onSubmit={(event) => { event.preventDefault(); void saveMethod(method); }}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-text">{method.name}</h3>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={method.enabled} onChange={(event) => updateMethod(method._id, "enabled", event.target.checked)} />
                  Enabled for students
                </label>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Display name" value={method.name} onChange={(value) => updateMethod(method._id, "name", value)} required minLength={2} maxLength={80} />
                <Field label="Reference slug" value={method.slug} onChange={(value) => updateMethod(method._id, "slug", value)} required minLength={2} maxLength={40} pattern="[a-z0-9-]+" />
                <Field label="Account holder" value={method.accountHolder} onChange={(value) => updateMethod(method._id, "accountHolder", value)} required={method.enabled} minLength={method.enabled ? 2 : undefined} maxLength={120} />
                <Field label="Account number / IBAN" value={method.accountNumber} onChange={(value) => updateMethod(method._id, "accountNumber", value)} required={method.enabled} minLength={method.enabled ? 3 : undefined} maxLength={120} />
                <Field label="Bank name (optional)" value={method.bankName || ""} onChange={(value) => updateMethod(method._id, "bankName", value)} />
                <ImageUploadField label="Payment QR code" folder="site-assets" value={method.qrCode || ""} onChange={(value) => updateMethod(method._id, "qrCode", value)} />
              </div>
              <label className="mt-3 block text-sm font-medium text-text">
                Instructions
                <textarea value={method.instructions} onChange={(event) => updateMethod(method._id, "instructions", event.target.value)} maxLength={1000} rows={2} className="mt-1 block w-full rounded-xl border border-slate-200 p-3 text-sm" />
              </label>
              <div className="mt-4 flex gap-2">
                <Button type="submit" size="sm" disabled={savingMethodId === method._id}>{savingMethodId === method._id ? "Saving..." : "Save Changes"}</Button>
                <Button type="button" size="sm" variant="destructive" onClick={() => deleteMethod(method)}>Delete</Button>
              </div>
              </form>
            </article>
          ))}
          {!loading && methods.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 p-7 text-center text-sm text-slate-500">
              Add JazzCash, Easypaisa, or Bank Transfer, then add valid account details and enable it.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ label, value, onChange, required = false, ...constraints }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; minLength?: number; maxLength?: number; pattern?: string }) {
  return (
    <label className="block text-sm font-medium text-text">
      {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
      <input required={required} {...constraints} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
    </label>
  );
}
