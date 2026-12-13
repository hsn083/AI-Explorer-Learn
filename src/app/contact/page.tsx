import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { Settings } from "@/models";
import {
  SUPPORT_EMAIL,
  SUPPORT_LOCATION,
  SUPPORT_PHONE,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_SECONDARY_PHONE,
  SUPPORT_SECONDARY_PHONE_DISPLAY,
} from "@/lib/contact-info";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const rows = await Settings.find({
    key: { $in: ["supportWhatsappNumber", "whatsappBusinessNumber"] },
    isPublic: true,
  }).select("key value").lean();
  const values = new Map(rows.map(({ key, value }) => [key, value]));
  const whatsapp = values.get("supportWhatsappNumber") || values.get("whatsappBusinessNumber");
  const whatsappNumber = typeof whatsapp === "string" ? whatsapp.replace(/\D/g, "") : "";
  const whatsappUrl = `https://wa.me/${whatsappNumber || SUPPORT_PHONE.replace(/\D/g, "")}?text=${encodeURIComponent("Hello AI Explorer, I need support.")}`;
  return (
    <PageShell>
      <PageHeader title="Contact Us" subtitle="Questions about courses, payments or your account? We're here to help." />
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:gap-6">
        <a href={`mailto:${SUPPORT_EMAIL}`} className="card block min-w-0 p-3 text-center sm:p-6">
          <div className="text-3xl mb-2">📧</div>
          <h3 className="font-bold text-text">Email</h3>
          <p className="mt-1 break-all text-[10px] text-primary sm:text-sm">{SUPPORT_EMAIL}</p>
        </a>
        <div className="card min-w-0 p-3 text-center sm:p-6">
          <div className="text-3xl mb-2">📱</div>
          <h3 className="font-bold text-text">Phone</h3>
          <a href={`tel:${SUPPORT_PHONE}`} className="mt-1 inline-block break-words text-[11px] text-primary sm:text-sm">{SUPPORT_PHONE_DISPLAY}</a>
          <a href={`tel:${SUPPORT_SECONDARY_PHONE}`} className="mt-1 block break-words text-[11px] text-primary sm:text-sm">{SUPPORT_SECONDARY_PHONE_DISPLAY}</a>
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-2 block text-[10px] text-primary hover:underline sm:text-xs">Message on WhatsApp</a>
        </div>
        <div className="card col-span-2 min-w-0 p-3 text-center sm:p-6">
          <div className="text-3xl mb-2">📍</div>
          <h3 className="font-bold text-text">Location</h3>
          <p className="mt-1 text-[11px] text-primary sm:text-sm">{SUPPORT_LOCATION}</p>
        </div>
      </div>
    </PageShell>
  );
}
