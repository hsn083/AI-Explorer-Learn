import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { formatPrice } from "@/lib/catalog-helpers";
import dbConnect from "@/lib/db";
import { Course, Package } from "@/models";
import { SITE_URL } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  await dbConnect();
  const pkg = await Package.findOne({ slug: params.slug, isPublished: true })
    .select("slug name description shortDescription image")
    .lean();
  if (!pkg) return {};

  const description = (pkg.shortDescription || pkg.description).replace(/\s+/g, " ").slice(0, 160);
  const canonical = `/packages/${encodeURIComponent(pkg.slug)}`;
  return {
    title: pkg.name,
    description,
    alternates: { canonical },
    openGraph: {
      title: pkg.name,
      description,
      url: new URL(canonical, SITE_URL).toString(),
      type: "website",
      ...(pkg.image ? { images: [pkg.image] } : {}),
    },
  };
}

export default async function PackagePage({ params }: { params: { slug: string } }) {
  await dbConnect();
  const pkg = await Package.findOne({ slug: params.slug, isPublished: true }).lean();
  if (!pkg) notFound();

  const refs = pkg.includedCourses || [];
  const ids = refs.filter((ref) => /^[a-f\d]{24}$/i.test(ref));
  const slugs = refs.filter((ref) => !/^[a-f\d]{24}$/i.test(ref));
  const included = await Course.find({
    isPublished: true,
    isArchived: { $ne: true },
    isDeletionPending: { $ne: true },
    $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }],
  }).select("title slug thumbnail totalLessons").lean();
  const hasArchivedCourse = await Course.exists({
    $and: [
      { $or: [{ isArchived: true }, { isDeletionPending: true }] },
      { $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }] },
    ],
  });

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl">
        <nav className="mb-8 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/" className="transition-colors hover:text-primary">Home</Link>
          <span>/</span>
          <Link href="/packages" className="transition-colors hover:text-primary">Packages</Link>
          <span>/</span>
          <span className="text-text">{pkg.name}</span>
        </nav>

        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h1 className="mb-4 text-3xl font-bold text-text">{pkg.name}</h1>
            <p className="mb-6 text-lg text-slate-600">{pkg.description}</p>
            <div className="mb-8 flex items-baseline gap-3">
              <span className="text-4xl font-bold text-primary">{formatPrice(pkg.discountedPrice ?? pkg.price)}</span>
              <span className="text-slate-500">/ {pkg.accessDuration.toLowerCase()} access</span>
            </div>
            <div className="mb-8 space-y-3">
              {[`${included.length} Courses`, ...pkg.features].map((feature) => (
                <div key={feature} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-600">✓</span>
                  <span className="text-slate-700">{feature}</span>
                </div>
              ))}
            </div>
            <div className="space-y-4">
              {hasArchivedCourse ? (
                <p role="status" className="rounded-2xl bg-amber-50 p-4 text-center text-sm text-amber-800">This package includes an unavailable course and cannot be purchased.</p>
              ) : (
                <Link href={`/checkout?package=${pkg.slug}`} className="block w-full rounded-2xl bg-primary py-4 text-center font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-blue-600">
                  Buy Now - {formatPrice(pkg.discountedPrice ?? pkg.price)}
                </Link>
              )}
              <Link href="/contact" className="block w-full rounded-2xl border border-slate-200 py-4 text-center font-semibold text-text hover:bg-slate-50">
                Contact for Custom Plan
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-100 bg-slate-50 p-8">
            <h2 className="mb-6 text-xl font-bold text-text">Included Courses ({included.length})</h2>
            <div className="space-y-4">
              {included.map((course, index) => (
                <Link key={course.slug} href={`/courses/${course.slug}`} className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-4 transition-colors hover:border-primary/40">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 font-bold text-blue-600">C{index + 1}</div>
                    <div>
                      <div className="font-medium text-text">{course.title}</div>
                      <div className="text-xs text-slate-500">{course.totalLessons} lessons • Certificate included</div>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-primary">Included</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
