"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { apiFetch, readApiResponse } from "@/lib/api-response";
import {
  RESET_DATA_CATEGORY_LABELS,
  RESET_DATA_CATEGORY_IDS,
  RESET_DATA_GROUPS,
  type ResetDataCategory,
} from "@/lib/reset-data-categories";

const CONFIRMATION_TEXT = "RESET DATA";

export function ResetDataButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<ResetDataCategory>>(new Set());
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const selectedIds = useMemo(() => Array.from(selected), [selected]);
  const has = (category: ResetDataCategory) => selected.has(category);
  const selectsPayments = has("paymentRecords") || has("paymentVerificationSubmissions");
  const selectsOrders = has("courseOrders") || has("packageOrders");
  const statisticsMayBeStale =
    (has("studentEnrollments") ||
      has("packageOrders") ||
      has("referralAttribution") ||
      has("affiliateCommissions")) &&
    !has("studentReportsStatistics");

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        setOpen(false);
        setConfirmation("");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting]);

  const close = () => {
    if (submitting) return;
    setOpen(false);
    setConfirmation("");
  };

  const toggle = (id: ResetDataCategory) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submit = async () => {
    if (!selectedIds.length || confirmation !== CONFIRMATION_TEXT || submitting) return;
    setSubmitting(true);
    try {
      const response = await apiFetch("/api/admin/reset-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: selectedIds, confirmation }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || data.message || "Selected data could not be reset.");

      toast.success("Selected data reset successfully.");
      setOpen(false);
      setSelected(new Set());
      setConfirmation("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Selected data could not be reset.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 sm:gap-2 sm:px-3 sm:text-sm"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Reset Data
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-data-title"
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
              <div className="flex gap-3">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700">
                  <AlertTriangle size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="reset-data-title" className="text-xl font-bold text-slate-900">Reset Website Data?</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Only the selected categories below will be permanently deleted. Unselected records are preserved, except for any dependent records explicitly described here. Courses, packages, instructors, admin accounts, settings and audit logs are protected.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                disabled={submitting}
                aria-label="Close reset data dialog"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </header>

            <div className="overflow-y-auto p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">
                  Select categories <span className="font-normal text-slate-500">({selected.size} selected)</span>
                </p>
                <div className="flex gap-3 text-sm">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setSelected(new Set(RESET_DATA_CATEGORY_IDS))}
                    className="font-semibold text-primary hover:underline disabled:opacity-50"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setSelected(new Set())}
                    className="font-semibold text-slate-600 hover:underline disabled:opacity-50"
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {RESET_DATA_GROUPS.map((group) => (
                  <fieldset key={group.title} className="rounded-xl border border-slate-200 p-4">
                    <legend className="px-1 text-sm font-bold text-slate-800">{group.title}</legend>
                    <div className="space-y-3">
                      {group.categories.map(({ id, label, description }) => (
                        <label key={id} className="flex cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            checked={has(id)}
                            onChange={() => toggle(id)}
                            disabled={submitting}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-slate-800">{label}</span>
                            {description && <span className="mt-0.5 block text-xs leading-5 text-slate-500">{description}</span>}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>

              {(has("studentAccounts") ||
                (selectsOrders && (!has("paymentRecords") || !has("paymentVerificationSubmissions"))) ||
                selectsPayments ||
                (has("walletBalances") && !has("walletTransactions")) ||
                (has("walletTransactions") && !has("walletBalances")) ||
                statisticsMayBeStale ||
                (has("referralAttribution") && !has("affiliateCommissions")) ||
                has("assignmentSubmissions")) && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  <p className="font-semibold">Dependency warning</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {has("studentAccounts") && (
                      <li>Matching student Affiliate profile records and app-owned profile images are included. Other unchecked student records will remain and may reference deleted accounts; course reviews and audit logs are preserved.</li>
                    )}
                    {selectsOrders && (!has("paymentRecords") || !has("paymentVerificationSubmissions")) && (
                      <li>Any unselected payment-status category will remain, even when its related orders are deleted.</li>
                    )}
                    {has("walletBalances") && !has("walletTransactions") && (
                      <li>Wallet transactions are not selected and will remain even if student wallet balances are deleted.</li>
                    )}
                    {statisticsMayBeStale && (
                      <li>Stored course, package, or affiliate counters may no longer match the remaining records. Select Student-related Reports &amp; Statistics to recalculate them.</li>
                    )}
                    {has("referralAttribution") && !has("affiliateCommissions") && (
                      <li>Affiliate commissions are not selected and will remain even though their referral attribution may be removed.</li>
                    )}
                    {has("assignmentSubmissions") && (
                      <li>Assignment submission records and their attachment references are removed; external attachments are preserved because no safe ownership-based cleanup is available.</li>
                    )}
                  </ul>
                  {selectsPayments && (
                    <p className="mt-2">
                      Selected payment records remove unshared payment-proof files and matching order proof references. Shared files, audit logs, and payment method configuration are preserved.
                    </p>
                  )}
                  {has("walletTransactions") && !has("walletBalances") && (
                    <p className="mt-2">Wallet balances are not selected and will remain.</p>
                  )}
                </div>
              )}

              {selectedIds.length > 0 && (
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">Selected categories</p>
                  <ul className="mt-2 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
                    {selectedIds.map((id) => <li key={id}>{RESET_DATA_CATEGORY_LABELS[id]}</li>)}
                  </ul>
                </div>
              )}

              <label className="mt-5 block text-sm font-medium text-slate-800">
                Type <span className="font-mono font-bold text-red-700">{CONFIRMATION_TEXT}</span> to confirm
                <input
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  disabled={submitting}
                  autoComplete="off"
                  spellCheck={false}
                  className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 disabled:bg-slate-100"
                />
              </label>
            </div>

            <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 p-5 sm:flex-row sm:justify-end sm:p-6">
              <button
                type="button"
                onClick={close}
                disabled={submitting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={!selected.size || confirmation !== CONFIRMATION_TEXT || submitting}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Resetting..." : "Confirm Reset"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
