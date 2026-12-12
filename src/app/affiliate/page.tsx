import Link from "next/link";
import { PageShell, PageHeader } from "@/components/layout/PageShell";

export default function AffiliateLandingPage() {
  return (
    <PageShell>
      <PageHeader title="Affiliate Program" subtitle="Share AI Explorer and earn a commission on every package your referrals buy." />
      <div className="mx-auto mb-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {[
          ["1. Sign up", "Create a free account and get your personal referral link."],
          ["2. Share", "Send your link to friends, your audience or your community."],
          ["3. Earn", "Get a commission when a referred student's first payment is approved."],
        ].map(([t, d]) => (
          <div key={t} className="card min-w-0 p-3 sm:p-5">
            <h3 className="mb-1 break-words text-sm font-bold text-text sm:text-base">{t}</h3>
            <p className="break-words text-[11px] text-slate-600 sm:text-sm">{d}</p>
          </div>
        ))}
      </div>
      <div className="text-center">
        <Link href="/register" className="inline-block bg-primary text-white px-8 py-3 rounded-xl font-semibold shadow-lg shadow-blue-500/25 hover:bg-blue-600 transition-colors">
          Get Your Referral Link
        </Link>
      </div>
    </PageShell>
  );
}
