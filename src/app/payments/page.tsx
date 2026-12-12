"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

interface PaymentMethodItem {
  _id: string;
  name: string;
  slug: string;
  accountHolder: string;
  accountNumber: string;
  bankName?: string;
  instructions?: string;
  qrCode?: string;
}

interface OrderItem {
  orderNumber: string;
  amount: number;
  currency: string;
  status: string;
  course?: { title: string; slug: string };
  package?: { name: string; slug: string };
  payments: Array<{ status: string; rejectionReason?: string; transactionId?: string }>;
}

function PaymentForm() {
  const params = useSearchParams();
  const router = useRouter();
  const orderReference = params.get("order");
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [methods, setMethods] = useState<PaymentMethodItem[]>([]);
  const [methodSlug, setMethodSlug] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [studentNote, setStudentNote] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState("");
  const proofInput = useRef<HTMLInputElement>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [proofError, setProofError] = useState("");

  useEffect(() => {
    if (!proof) {
      setProofPreview("");
      return;
    }
    const previewUrl = URL.createObjectURL(proof);
    setProofPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [proof]);

  useEffect(() => {
    if (!orderReference) {
      setLoading(false);
      setError("Open a purchase confirmation first to create an order.");
      return;
    }
    let active = true;
    Promise.all([
      apiFetch(`/api/orders/${encodeURIComponent(orderReference)}`),
      apiFetch("/api/payment-methods"),
    ])
      .then(async ([orderResponse, methodsResponse]) => {
        const orderData = await readApiResponse(orderResponse);
        const methodData = await readApiResponse(methodsResponse);
        if (!orderResponse.ok) throw new Error(orderData.error || "Could not load this order.");
        if (!methodsResponse.ok) throw new Error(methodData.error || "Could not load payment methods.");
        if (!active) return;
        setOrder(orderData.order);
        setMethods(methodData.methods || []);
        setMethodSlug(methodData.methods?.[0]?.slug || "");
      })
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Could not load payment details."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [orderReference]);

  const latestPayment = order?.payments?.[0];
  const itemName = order?.course?.title || (order?.package ? `${order.package.name} Package` : "Purchase");
  const awaitingReview = order?.status === "pending_verification" || latestPayment?.status === "pending";
  const approved = order?.status === "approved" || order?.status === "paid";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!orderReference || !methodSlug) return toast.error("Choose an enabled payment method.");
    if (!transactionId.trim() && !proof) {
      setProofError("Please upload a payment screenshot or enter a transaction ID.");
      toast.error("Please upload a payment screenshot or enter a transaction ID.");
      proofInput.current?.focus();
      return;
    }
    setProofError("");
    setSubmitting(true);
    setUploadProgress(proof ? 0 : null);
    try {
      const body = new FormData();
      body.set("orderReference", orderReference);
      body.set("paymentMethod", methodSlug);
      body.set("transactionId", transactionId.trim());
      body.set("studentNote", studentNote.trim());
      if (proof) body.set("proof", proof);
      const data = await new Promise<{ error?: string; orderNumber: string; amount: number }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/payments/submit");
        request.upload.onprogress = (progressEvent) => {
          if (proof && progressEvent.lengthComputable) {
            setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
          }
        };
        request.onload = () => {
          let result: { error?: string; orderNumber: string; amount: number };
          try {
            result = JSON.parse(request.responseText);
          } catch {
            reject(new Error("The payment submission returned an invalid response."));
            return;
          }
          if (request.status < 200 || request.status >= 300) {
            reject(new Error(result.error || "Could not submit payment."));
            return;
          }
          resolve(result);
        };
        request.onerror = () => reject(new Error("Payment submission failed. Check your connection and try again."));
        request.send(body);
      });
      router.push(`/payments/confirmation?invoice=${encodeURIComponent(data.orderNumber)}&amount=${data.amount}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not submit payment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="mx-auto max-w-3xl text-sm text-slate-500">Loading order and payment methods...</p>;
  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-100 bg-white p-7 text-center">
        <h1 className="text-2xl font-bold text-text">Payment details unavailable</h1>
        <p className="mt-3 text-slate-600">{error || "Order not found."}</p>
        <Button className="mt-5" asChild><Link href="/courses">Browse courses</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-text">Payment details</h1>
      <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Purchase</p>
            <p className="mt-1 font-semibold text-text">{itemName}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-500">Exact amount due</p>
            <p className="text-2xl font-bold text-primary">{formatPrice(order.amount)}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-500">Order reference</p>
        <p className="font-mono font-semibold text-text">{order.orderNumber}</p>
      </div>

      {approved ? (
        <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-6">
          <h2 className="font-semibold text-green-800">Payment approved</h2>
          <p className="mt-2 text-sm text-green-700">Your access has been activated. Visit My Courses to start learning.</p>
          <Button className="mt-4" asChild><Link href="/student/my-courses">My Courses</Link></Button>
        </div>
      ) : awaitingReview ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="font-semibold text-amber-800">Pending verification</h2>
          <p className="mt-2 text-sm text-amber-700">Your payment proof is being reviewed. Course access is only activated after approval.</p>
        </div>
      ) : (
        <>
          {latestPayment?.status === "rejected" && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
              <p className="font-semibold">Previous submission rejected</p>
              <p className="mt-1">{latestPayment.rejectionReason || "Please correct the payment proof and submit again."}</p>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-6">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-text">Choose a payment method <span className="text-red-600" aria-hidden="true">*</span></h2>
              {methods.length === 0 ? (
                <p className="mt-3 text-sm text-amber-700">No payment methods are currently available. Please contact support.</p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {methods.map((method) => (
                    <label key={method._id} className={`cursor-pointer rounded-xl border p-4 ${methodSlug === method.slug ? "border-primary bg-primary/5" : "border-slate-200"}`}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        required
                        value={method.slug}
                        checked={methodSlug === method.slug}
                        onChange={() => setMethodSlug(method.slug)}
                        className="mr-2 accent-blue-600"
                      />
                      <span className="font-medium text-text">{method.name}</span>
                    </label>
                  ))}
                </div>
              )}
              {methods.map((method) => method.slug === methodSlug && (
                <div key={method._id} className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
                  <p><span className="text-slate-500">Account holder:</span> {method.accountHolder}</p>
                  {method.bankName && <p className="mt-1"><span className="text-slate-500">Bank:</span> {method.bankName}</p>}
                  <p className="mt-1"><span className="text-slate-500">Account / IBAN:</span> <span className="font-mono font-semibold">{method.accountNumber}</span></p>
                  {method.instructions && <p className="mt-3 whitespace-pre-wrap text-slate-600">{method.instructions}</p>}
                  {method.qrCode && <img src={method.qrCode} alt={`${method.name} QR code`} className="mt-4 max-h-48 rounded-lg border border-slate-200 bg-white p-2" />}
                </div>
              ))}
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-text">Submit payment proof</h2>
              <p className="mt-1 text-sm text-slate-500">At least one proof method is required. Uploads: JPG, PNG, or WEBP; up to 5 MB.</p>
              <label className="mt-4 block text-sm font-medium text-text">
                Transaction ID / Payment ID
                <input
                  value={transactionId}
                  onChange={(event) => setTransactionId(event.target.value)}
                  maxLength={120}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  placeholder="Optional if a screenshot is attached"
                />
              </label>
              <label className="mt-4 block text-sm font-medium text-text">
                Payment screenshot
                <input
                  ref={proofInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  disabled={submitting}
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    if (!file) {
                      setProof(null);
                      return;
                    }
                    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                      toast.error("Choose a JPG, PNG, or WEBP screenshot.");
                      event.currentTarget.value = "";
                      setProof(null);
                    } else if (file.size > 5 * 1024 * 1024) {
                      toast.error("Screenshot must be no larger than 5 MB.");
                      event.currentTarget.value = "";
                      setProof(null);
                    } else {
                      setProof(file);
                    }
                  }}
                  className="mt-1 block w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </label>
              {proofError && <p role="alert" className="mt-2 text-sm text-red-600">{proofError}</p>}
              {proof && proofPreview && (
                <div className="mt-3 flex flex-wrap items-start gap-3">
                  <img src={proofPreview} alt="Selected payment screenshot preview" className="max-h-48 max-w-full rounded-lg border border-slate-200 object-contain" />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setProof(null);
                      if (proofInput.current) proofInput.current.value = "";
                    }}
                    className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
                  >
                    Remove screenshot
                  </button>
                </div>
              )}
              {submitting && proof && uploadProgress !== null && (
                <div className="mt-3" aria-live="polite">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full bg-primary transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Uploading screenshot: {uploadProgress}%</p>
                </div>
              )}
              <label className="mt-4 block text-sm font-medium text-text">
                Note (optional)
                <textarea
                  value={studentNote}
                  onChange={(event) => setStudentNote(event.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="mt-1 block w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                />
              </label>
            </section>

            <Button type="submit" fullWidth size="lg" disabled={submitting || methods.length === 0}>
              {submitting ? "Submitting..." : latestPayment?.status === "rejected" ? "Resubmit Payment Proof" : "Submit Payment"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <Suspense fallback={<p className="text-center text-slate-500">Loading payment details...</p>}>
        <PaymentForm />
      </Suspense>
    </main>
  );
}
