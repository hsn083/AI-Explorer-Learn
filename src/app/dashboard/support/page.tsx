import {
  SUPPORT_EMAIL,
  SUPPORT_LOCATION,
  SUPPORT_PHONE,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_SECONDARY_PHONE,
  SUPPORT_SECONDARY_PHONE_DISPLAY,
} from "@/lib/contact-info";

export default function SupportPage() {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-text mb-6">Support</h1>
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-3 text-sm text-slate-600">
        <p>Need help with a course, payment or your account? Reach us any time:</p>
        <p>📧 <a className="text-primary hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
        <p>📱 <a className="text-primary hover:underline" href={`tel:${SUPPORT_PHONE}`}>{SUPPORT_PHONE_DISPLAY}</a></p>
        <p>📱 <a className="text-primary hover:underline" href={`tel:${SUPPORT_SECONDARY_PHONE}`}>{SUPPORT_SECONDARY_PHONE_DISPLAY}</a></p>
        <p>📍 {SUPPORT_LOCATION}</p>
        <p>Please include your order number if your question is about a payment.</p>
      </div>
    </div>
  );
}
