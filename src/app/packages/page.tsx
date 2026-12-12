import Link from "next/link";
import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { formatPrice } from "@/lib/catalog-helpers";
import dbConnect from "@/lib/db";
import { Package } from "@/models";

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  await dbConnect();
  const packages = await Package.find({ isPublished: true }).sort({ createdAt: -1 }).lean();
  return (
    <PageShell>
      <PageHeader title="Learning Packages" subtitle="Bundle courses together and save. Pay once, learn for life." />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {packages.map((p) => (
          <div key={p.slug} className="card flex min-w-0 flex-col p-3 sm:p-6">
            <h2 className="break-words text-base font-bold text-text sm:text-xl">{p.name}</h2>
            <p className="mb-3 mt-1 break-words text-xs text-slate-500 sm:mb-4 sm:text-sm">{p.description}</p>
            <p className="mb-3 break-words text-xl font-bold text-primary sm:mb-4 sm:text-3xl">{formatPrice(p.discountedPrice ?? p.price)}</p>
            <ul className="mb-4 min-w-0 flex-1 space-y-2 break-words text-xs text-slate-600 sm:mb-6 sm:text-sm">
              <li>✓ {p.includedCourses.length} Courses</li>
              {p.features.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>
            <Link href={`/packages/${p.slug}`} className="flex min-h-11 items-center justify-center rounded-xl bg-primary px-2 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-blue-600 sm:text-sm">
              View Package
            </Link>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
