"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ui/ImageUploadField";

const tabs = [
  "General","Homepage","WhatsApp","Affiliate & Instructor","Payment","SEO","Email","Social","Footer",
] as const;

export default function AdminSettingsPage() {
  const [active, setActive] = useState<(typeof tabs)[number]>("General");
  const [values, setValues] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [smtpPasswordDraft, setSmtpPasswordDraft] = useState("");
  const [smtpPasswordConfigured, setSmtpPasswordConfigured] = useState(false);

  useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get("tab");
    if (tabs.some((tab) => tab === requestedTab)) setActive(requestedTab as (typeof tabs)[number]);
  }, []);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load settings.");
      setValues(data.settings || {});
      setSmtpPasswordConfigured(Boolean(data.configuredSecrets?.smtpPassword));
    }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not load settings."));
  }, []);

  const set = (key: string, value: any) => setValues((current) => ({ ...current, [key]: value }));
  const field = (key: string, label: string, type = "text", placeholder = "") => (
    <label className="grid gap-1 text-sm font-medium text-slate-700">
      {label}
      {type === "textarea" ? (
        <textarea value={values[key] ?? ""} onChange={(event) => set(key, event.target.value)} placeholder={placeholder} className="min-h-24 rounded-xl border border-slate-200 px-3 py-2" />
      ) : (
        <input type={type} value={values[key] ?? ""} onChange={(event) => set(key, type === "number" ? Number(event.target.value) : event.target.value)} placeholder={placeholder} className="rounded-xl border border-slate-200 px-3 py-2" />
      )}
    </label>
  );

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...values };
      if (smtpPasswordDraft.trim()) payload.smtpPassword = smtpPasswordDraft;
      const response = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save settings.");
      if (smtpPasswordDraft.trim()) {
        setSmtpPasswordConfigured(true);
        setSmtpPasswordDraft("");
      }
      toast.success("Settings saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-sm font-medium text-primary">Central configuration</p><h1 className="mt-1 text-3xl font-bold text-text">Website Settings</h1></div>
        <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button>
      </div>
      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-slate-200">
        {tabs.map((tab) => <button key={tab} onClick={() => setActive(tab)} className={`shrink-0 border-b-2 px-3 py-3 text-sm ${active === tab ? "border-primary font-semibold text-primary" : "border-transparent text-slate-500"}`}>{tab}</button>)}
      </div>
      <div className="mt-6 grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        {active === "General" && <>
          {field("websiteName","Website name")}{field("websiteDescription","Website description","textarea")}
          {field("websiteUrl","Website URL","url")}
          <ImageUploadField label="Website logo" folder="site-assets" value={values.websiteLogo || ""} onChange={(value) => set("websiteLogo", value)} />
          <ImageUploadField label="Website favicon" folder="site-assets" value={values.websiteFavicon || ""} onChange={(value) => set("websiteFavicon", value)} />
          {field("contactEmail","Contact email","email")}
          {field("supportEmail","Support email","email")}{field("contactPhone","Contact phone","tel")}
          {field("businessAddress","Business address","textarea")}{field("timezone","Timezone")}
          {field("defaultCurrency","Default currency")}{field("currencySymbol","Currency symbol")}
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={Boolean(values.maintenanceMode)} onChange={(e) => set("maintenanceMode", e.target.checked)} />Maintenance mode</label>
          {field("maintenanceMessage","Maintenance message","textarea")}
        </>}
        {active === "Homepage" && <>
          {field("homepageWelcome","Hero welcome text")}
          {field("homepageHeroTitle","Hero title")}
          {field("homepageHeroAccent","Hero highlighted text")}
          {field("homepageHeroDescription","Hero description","textarea")}
          {field("homepagePrimaryCtaLabel","Primary button label")}
          {field("homepagePrimaryCtaUrl","Primary button path","text","/courses")}
          {field("homepageSecondaryCtaLabel","Secondary button label")}
          {field("homepageSecondaryCtaUrl","Secondary button path","text","/packages")}
          {field("homepagePackageHeading","Packages heading")}
          {field("homepagePackageDescription","Packages description","textarea")}
          {field("homepageCourseHeading","Courses heading")}
          {field("homepageCourseDescription","Courses description","textarea")}
          {field("homepageInstructorHeading","Instructors heading")}
          {field("homepageInstructorDescription","Instructors description","textarea")}
          {field("homepageCtaHeading","Bottom call-to-action heading")}
          {field("homepageCtaDescription","Bottom call-to-action description","textarea")}
        </>}
        {active === "WhatsApp" && <>
          {field("whatsappBusinessNumber","Primary WhatsApp number")}{field("primaryWhatsappNumber","Primary / main number")}
          {field("supportWhatsappNumber","Support WhatsApp number")}{field("salesWhatsappNumber","Sales WhatsApp number")}
          {field("whatsappCountryCode","Default country code")}{field("defaultPurchaseMessage","Default purchase message","textarea")}
          {field("courseInquiryMessage","Course inquiry message","textarea")}{field("packageInquiryMessage","Package inquiry message","textarea")}
          {field("affiliateInquiryMessage","Affiliate inquiry message","textarea")}{field("supportMessage","Support message","textarea")}
        </>}
        {active === "Affiliate & Instructor" && <>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={values.affiliateSystemEnabled !== false} onChange={(e) => set("affiliateSystemEnabled", e.target.checked)} />Affiliate system enabled</label>
          {field("affiliateDefaultCommission","Default affiliate commission (%)","number")}{field("affiliateCourseCommission","Course commission (%)","number")}
          {field("affiliatePackageCommission","Package commission (%)","number")}{field("affiliateHoldingPeriod","Holding period (days)","number")}
          {field("minimumWithdrawalAmount","Minimum withdrawal amount","number")}{field("instructorDefaultRevenueShare","Default instructor revenue share (%)","number")}
        </>}
        {active === "Payment" && <>
          {field("paymentInstructions","Payment instructions","textarea")}{field("paymentProofMaxSizeMB","Maximum proof size (MB)","number")}
          {field("allowedProofFormats","Allowed proof formats")}{field("refundPolicy","Refund policy","textarea")}
        </>}
        {active === "SEO" && <>
          {field("seoMetaTitle","Default meta title")}{field("seoMetaDescription","Meta description","textarea")}
          {field("seoKeywords","Keywords")}<ImageUploadField label="Open Graph image" folder="site-assets" value={values.openGraphImage || ""} onChange={(value) => set("openGraphImage", value)} />{field("googleVerificationCode","Google verification code")}
        </>}
        {active === "Email" && <>
          {field("senderName","Sender name")}{field("senderEmail","Sender email","email")}
          {field("smtpHost","SMTP host")}{field("smtpPort","SMTP port","number")}
          {field("smtpUser","SMTP username")}
          <label className="grid gap-1 text-sm font-medium text-slate-700">SMTP password
            <input type="password" autoComplete="new-password" value={smtpPasswordDraft} onChange={(event) => setSmtpPasswordDraft(event.target.value)} placeholder="Leave blank to keep the current password" className="rounded-xl border border-slate-200 px-3 py-2" />
            <span className="text-xs font-normal text-slate-500">{smtpPasswordConfigured ? "An SMTP password is configured. The saved value is never returned to the browser." : "No saved SMTP password. You may set SMTP_PASS on the server or enter one here."}</span>
          </label>
        </>}
        {active === "Social" && <>
          {field("facebook","Facebook URL","url")}{field("instagram","Instagram URL","url")}{field("youtube","YouTube URL","url")}
          {field("tiktok","TikTok URL","url")}{field("linkedin","LinkedIn URL","url")}
        </>}
        {active === "Footer" && <>
          {field("footerDescription","Footer description","textarea")}{field("copyrightText","Copyright text","textarea")}
        </>}
      </div>
    </div>
  );
}
