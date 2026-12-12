import { PageShell, PageHeader } from "@/components/layout/PageShell";

export default function AboutPage() {
  return (
    <PageShell>
      <PageHeader title="About AI Explorer" subtitle="Practical skills, taught simply, for people who want real opportunities." />
      <div className="max-w-3xl mx-auto space-y-6 text-slate-600 leading-relaxed">
        <p>
          AI Explorer is an online learning platform built for learners in Pakistan. We teach in-demand digital skills such as
          video editing, graphic design, web development, freelancing and AI tools, with lessons you can follow at your own pace.
        </p>
        <p>
          Every course ends with a verifiable certificate, and our packages let you learn several skills for one price. You can also
          share AI Explorer with friends through our affiliate program and earn a commission on every package they buy.
        </p>
        <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-3 sm:gap-4">
          {[
            ["Practical", "Project-based lessons you can use right away."],
            ["Affordable", "Local payment methods: Easypaisa, JazzCash, bank transfer."],
            ["Recognised", "Certificates with a public verification link."],
          ].map(([t, d]) => (
            <div key={t} className="card min-w-0 p-3 sm:p-5">
              <h3 className="mb-1 break-words text-sm font-bold text-text sm:text-base">{t}</h3>
              <p className="break-words text-[11px] sm:text-sm">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
