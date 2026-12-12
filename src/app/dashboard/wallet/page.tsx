"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

interface WalletData {
  availableBalance: number;
  pendingCommission: number;
  reservedWithdrawalBalance: number;
  totalEarnings: number;
  totalWithdrawals: number;
}

export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [minimum, setMinimum] = useState(500);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("JazzCash");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [withdrawalErrors, setWithdrawalErrors] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    try {
      const response = await apiFetch("/api/student/withdrawals", { cache: "no-store" });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Could not load wallet.");
      setWallet(result.financials);
      setWithdrawals(result.withdrawals || []);
      setTransactions(result.transactions || []);
      setMinimum(result.minimumWithdrawalAmount || 500);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load wallet.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 15000);
    const refreshOnReturn = () => void refresh();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refresh]);

  const submitWithdrawal = async () => {
    const errors: Record<string, string> = {};
    const numericAmount = Number(amount);
    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount < minimum || numericAmount > (wallet?.availableBalance || 0)) {
      errors.amount = `Enter an amount between ${formatPrice(minimum)} and your available balance.`;
    }
    if (!paymentMethod) errors.paymentMethod = "Select a payment method.";
    if (accountHolder.trim().length < 2) errors.accountHolder = "Account holder name is required.";
    if (accountNumber.trim().length < 4) errors.accountNumber = "Enter a valid account number or IBAN.";
    if (mobileNumber.trim() && !/^[+0-9() .-]{7,30}$/.test(mobileNumber.trim())) {
      errors.mobileNumber = "Enter a valid mobile number or leave this optional field blank.";
    }
    setWithdrawalErrors(errors);
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      toast.error("Please fill in all required fields.");
      document.getElementById(`withdrawal-${firstInvalid}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch("/api/student/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          paymentMethod,
          accountHolder,
          accountNumber,
          mobileNumber,
        }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Could not submit withdrawal.");
      setShowForm(false);
      setAmount("");
      setAccountHolder("");
      setAccountNumber("");
      setMobileNumber("");
      setWithdrawalErrors({});
      await refresh();
      toast.success("Withdrawal request submitted. It remains pending until admin processing.");
      if (result.whatsappUrl) window.open(result.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (submitError) {
      toast.error(submitError instanceof Error ? submitError.message : "Could not submit withdrawal.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading wallet...</p>;
  if (error && !wallet) return <p role="alert" className="rounded-xl bg-red-50 p-6 text-sm text-red-700">{error}</p>;
  if (!wallet) return null;

  const stats = [
    { label: "Available Balance", value: wallet.availableBalance },
    { label: "Pending Commission", value: wallet.pendingCommission },
    { label: "Total Earnings", value: wallet.totalEarnings },
    { label: "Total Withdrawn", value: wallet.totalWithdrawals },
  ];
  const transactionLabel: Record<string, string> = {
    commission_credit: "Commission credit",
    withdrawal: "Withdrawal (legacy)",
    withdrawal_reserved: "Withdrawal reserved",
    withdrawal_paid: "Withdrawal paid",
    withdrawal_refunded: "Withdrawal refunded",
  };

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-text">Wallet</h1><p className="mt-1 text-xs text-slate-500">Updated from commission and withdrawal records; refreshes every 15 seconds.</p></div>
        <Button size="sm" variant="outline" onClick={() => void refresh()}>Refresh</Button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-6">
            <p className="break-words text-[11px] text-slate-500 sm:text-sm">{item.label}</p>
            <p className="mt-1 break-words text-lg font-bold text-text sm:text-2xl">{formatPrice(item.value)}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-100 bg-white p-6 text-sm text-slate-600 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>Reserved for pending withdrawals: <strong>{formatPrice(wallet.reservedWithdrawalBalance)}</strong></span>
          <Button onClick={() => setShowForm((value) => !value)} disabled={wallet.availableBalance < minimum}>
            {showForm ? "Cancel" : "Withdraw Commission"}
          </Button>
        </div>
        {showForm && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {Object.keys(withdrawalErrors).length > 0 && <p role="alert" className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">Please fill in all required fields.</p>}
            <label className="grid gap-1">Amount (minimum {formatPrice(minimum)}) <span className="text-red-600" aria-hidden="true">*</span>
              <input id="withdrawal-amount" type="number" min={minimum} max={wallet.availableBalance} step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setWithdrawalErrors((current) => ({ ...current, amount: "" })); }} aria-invalid={Boolean(withdrawalErrors.amount)} className={`rounded-xl border px-3 py-2 ${withdrawalErrors.amount ? "border-red-500" : "border-slate-200"}`} />
              {withdrawalErrors.amount && <span className="text-xs text-red-600">{withdrawalErrors.amount}</span>}
            </label>
            <label className="grid gap-1">Payment method <span className="text-red-600" aria-hidden="true">*</span>
              <select id="withdrawal-paymentMethod" required value={paymentMethod} onChange={(e) => { setPaymentMethod(e.target.value); setWithdrawalErrors((current) => ({ ...current, paymentMethod: "" })); }} className={`rounded-xl border px-3 py-2 ${withdrawalErrors.paymentMethod ? "border-red-500" : "border-slate-200"}`}><option value="">Select a method</option><option>JazzCash</option><option>Easypaisa</option><option>Bank Transfer</option></select>
              {withdrawalErrors.paymentMethod && <span className="text-xs text-red-600">{withdrawalErrors.paymentMethod}</span>}
            </label>
            <label className="grid gap-1">Account holder <span className="text-red-600" aria-hidden="true">*</span><input id="withdrawal-accountHolder" required minLength={2} maxLength={120} value={accountHolder} onChange={(e) => { setAccountHolder(e.target.value); setWithdrawalErrors((current) => ({ ...current, accountHolder: "" })); }} aria-invalid={Boolean(withdrawalErrors.accountHolder)} className={`rounded-xl border px-3 py-2 ${withdrawalErrors.accountHolder ? "border-red-500" : "border-slate-200"}`} />{withdrawalErrors.accountHolder && <span className="text-xs text-red-600">{withdrawalErrors.accountHolder}</span>}</label>
            <label className="grid gap-1">Account number / IBAN <span className="text-red-600" aria-hidden="true">*</span><input id="withdrawal-accountNumber" required minLength={4} maxLength={120} value={accountNumber} onChange={(e) => { setAccountNumber(e.target.value); setWithdrawalErrors((current) => ({ ...current, accountNumber: "" })); }} aria-invalid={Boolean(withdrawalErrors.accountNumber)} className={`rounded-xl border px-3 py-2 ${withdrawalErrors.accountNumber ? "border-red-500" : "border-slate-200"}`} />{withdrawalErrors.accountNumber && <span className="text-xs text-red-600">{withdrawalErrors.accountNumber}</span>}</label>
            <label className="grid gap-1 sm:col-span-2">Mobile number (optional)<input id="withdrawal-mobileNumber" type="tel" maxLength={30} value={mobileNumber} onChange={(e) => { setMobileNumber(e.target.value); setWithdrawalErrors((current) => ({ ...current, mobileNumber: "" })); }} aria-invalid={Boolean(withdrawalErrors.mobileNumber)} className={`rounded-xl border px-3 py-2 ${withdrawalErrors.mobileNumber ? "border-red-500" : "border-slate-200"}`} />{withdrawalErrors.mobileNumber && <span className="text-xs text-red-600">{withdrawalErrors.mobileNumber}</span>}</label>
            <div className="sm:col-span-2"><Button onClick={submitWithdrawal} disabled={saving}>{saving ? "Submitting..." : "Submit withdrawal"}</Button></div>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-text">Withdrawal requests</h2>
          {withdrawals.length === 0 ? <p className="mt-3 text-sm text-slate-500">No withdrawal requests yet.</p> : (
            <div className="mt-3 divide-y divide-slate-100">{withdrawals.map((item) => (
              <div key={item._id} className="flex justify-between gap-3 py-3 text-sm">
                <span>{item.paymentMethod}<span className="block text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()} · #{String(item._id).slice(-8)}</span></span>
                <span className="text-right font-semibold">{formatPrice(item.amount)}<span className="block text-xs font-normal">{item.status}</span></span>
              </div>
            ))}</div>
          )}
        </section>
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-text">Wallet transaction history</h2>
          {transactions.length === 0 ? <p className="mt-3 text-sm text-slate-500">No transactions yet.</p> : (
            <div className="mt-3 divide-y divide-slate-100">{transactions.map((item) => (
              <div key={item._id} className="flex justify-between gap-3 py-3 text-sm">
                <span>{transactionLabel[item.type] || item.type}<span className="block text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()} · {item.description}</span>
                  {item.referenceId && <span className="block text-xs text-slate-400">Reference: {String(item.referenceId)}</span>}
                </span>
                <span className="text-right font-semibold">{formatPrice(item.amount)}<span className="block text-xs font-normal">{item.status}</span></span>
              </div>
            ))}</div>
          )}
        </section>
      </div>
    </div>
  );
}
