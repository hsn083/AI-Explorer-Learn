import { PageShell, PageHeader } from "@/components/layout/PageShell";

export default function Page() {
  return (
    <PageShell>
      <PageHeader title="Refund Policy" subtitle="Last updated: December 2026" />
      <div className="max-w-3xl mx-auto space-y-5 text-slate-600 leading-relaxed">
        <p>If a course is not what you expected, contact support within 7 days of your approved payment with your order number. Refunds are reviewed case by case.</p>
        <p>Approved refunds are returned through the same method used for payment, and any related affiliate commission is reversed.</p>
        <p className="text-sm text-slate-400">
          This is a template. Have it reviewed against your business and local regulations before launch.
        </p>
      </div>
    </PageShell>
  );
}
