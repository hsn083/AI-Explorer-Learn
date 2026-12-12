import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { SUPPORT_EMAIL } from "@/lib/contact-info";

export default function Page() {
  return (
    <PageShell>
      <PageHeader title="Privacy Policy" subtitle="Last updated: December 2026" />
      <div className="max-w-3xl mx-auto space-y-5 text-slate-600 leading-relaxed">
        <p>We collect the information you give us when you register (name, email, phone) and basic usage data needed to run your account. We use it to deliver courses, process payments, send account emails and prevent fraud.</p>
        <p>We never sell your personal data. Payment receipts you submit are used only to verify your payment. You can ask us to delete your account by emailing <a className="text-primary hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
        <p className="text-sm text-slate-400">
          This is a template. Have it reviewed against your business and local regulations before launch.
        </p>
      </div>
    </PageShell>
  );
}
