import { PageShell, PageHeader } from "@/components/layout/PageShell";

export default function Page() {
  return (
    <PageShell>
      <PageHeader title="Terms & Conditions" subtitle="Last updated: December 2026" />
      <div className="max-w-3xl mx-auto space-y-5 text-slate-600 leading-relaxed">
        <p>By creating an account you agree to use AI Explorer for personal learning, not to share your login, and not to redistribute course content.</p>
        <p>Access is granted after an administrator verifies your payment. Affiliate commissions are paid only on approved purchases and may be reversed if a payment is refunded or found fraudulent. We may suspend accounts that break these terms.</p>
        <p className="text-sm text-slate-400">
          This is a template. Have it reviewed against your business and local regulations before launch.
        </p>
      </div>
    </PageShell>
  );
}
