"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalog-helpers";

interface PurchaseItem {
  slug: string;
  name: string;
  price: number;
  description: string;
}

interface CreatedOrder {
  orderNumber: string;
  amount: number;
  currency: string;
}

export function PurchaseConfirmation({ item }: { item: PurchaseItem }) {
  const router = useRouter();
  const [order, setOrder] = useState<CreatedOrder | null>(null);
  const [student, setStudent] = useState<{ name: string; email: string } | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const createOrder = async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageSlug: item.slug }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not start this purchase.");
      setOrder(data.order);
      setStudent(data.student);

      const settingsResponse = await apiFetch("/api/payment-methods");
      if (settingsResponse.ok) {
        const settings = await readApiResponse(settingsResponse);
        setWhatsappNumber(settings.whatsappNumber || "");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start this purchase.");
    } finally {
      setLoading(false);
    }
  };

  const phone = whatsappNumber.replace(/\D/g, "");
  const message = order && student
    ? [
        "AI Explorer purchase enquiry",
        `Student: ${student.name}`,
        `Email: ${student.email}`,
        `Package: ${item.name}`,
        `Reference item: ${item.slug}`,
        `Price: ${formatPrice(order.amount)}`,
        `Order reference: ${order.orderNumber}`,
      ].join("\n")
    : "";
  const whatsappUrl = phone && message
    ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    : "";

  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">Purchase confirmation</p>
      <h1 className="mt-2 text-3xl font-bold text-text">{item.name}</h1>
      <p className="mt-3 text-slate-600">{item.description}</p>
      <div className="mt-7 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Selected package</p>
            <p className="mt-1 font-semibold text-text">{item.name}</p>
          </div>
          <p className="text-2xl font-bold text-primary">{formatPrice(order?.amount ?? item.price)}</p>
        </div>
        {order ? (
          <div className="mt-5 border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-500">Order reference</p>
            <p className="mt-1 font-mono font-semibold text-text">{order.orderNumber}</p>
            <p className="mt-3 text-sm text-slate-600">
              Your order is already listed in Orders Management. Send your payment confirmation on WhatsApp with this order reference; the admin will confirm your payment there and activate your package.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              {whatsappUrl ? (
                <Button asChild>
                  <a href={whatsappUrl} target="_blank" rel="noreferrer">Continue through WhatsApp</a>
                </Button>
              ) : (
                <Button disabled title="WhatsApp number has not been configured by an admin.">WhatsApp not configured</Button>
              )}
              <Button variant="outline" onClick={() => router.push(`/payments?order=${encodeURIComponent(order.orderNumber)}`)}>
                Continue to payment details
              </Button>
            </div>
          </div>
        ) : (
          <Button className="mt-6" onClick={createOrder} disabled={loading}>
            {loading ? "Preparing order..." : "Continue purchase"}
          </Button>
        )}
      </div>
    </section>
  );
}
