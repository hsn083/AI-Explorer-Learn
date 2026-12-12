import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { formatPrice } from "@/lib/catalog-helpers";
import dbConnect from "@/lib/db";
import { Course, Package } from "@/models";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({ params }: { params: { slug: string } }) {
  await dbConnect();
  const course = await Course.findOne({ slug: params.slug, isPublished: true, isArchived: { $ne: true }, isDeletionPending: { $ne: true } })
    .select("slug title description thumbnail totalLessons duration level category instructor")
    .populate("category", "name")
    .populate("instructor", "name")
    .lean();
  if (!course) notFound();

  const inPackages = await Package.find({
    isPublished: true,
    includedCourses: { $in: [course.slug, String(course._id)] },
  }).select("name slug price discountedPrice").lean();
  const categoryName = (course.category as { name?: string } | null)?.name || "Course";
  const instructorName = (course.instructor as { name?: string } | null)?.name || "AI Explorer";

  return (
    <PageShell>
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <nav className="mb-6 flex items-center gap-2 text-sm text-slate-500">
            <Link href="/courses" className="hover:text-primary">Courses</Link>
            <span>/</span>
            <span className="text-text">{course.title}</span>
          </nav>
          <img src={course.thumbnail} alt={course.title} className="mb-6 h-72 w-full rounded-3xl object-cover" />
          <span className="badge bg-primary/10 uppercase tracking-wider text-primary">{categoryName}</span>
          <h1 className="mb-3 mt-3 text-3xl font-bold text-text">{course.title}</h1>
          <p className="text-lg text-slate-600">{course.description}</p>
          <p className="mt-4 text-sm text-slate-500">
            By {instructorName} · {course.totalLessons} lessons · {course.duration} · {course.level}
          </p>
        </div>

        <aside className="lg:col-span-2">
          <div className="card sticky top-28 p-6">
            <p className="mb-4 text-sm leading-6 text-slate-600">
              Individual course purchases are unavailable. Explore our learning packages for purchase options.
            </p>
            <Link href="/packages" className="block w-full rounded-xl bg-primary py-3 text-center font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-blue-600">
              Browse Packages
            </Link>
            {inPackages.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-sm font-semibold text-text">Also included in</p>
                <ul className="space-y-2">
                  {inPackages.map((pkg) => (
                    <li key={String(pkg._id)}>
                      <Link href={`/packages/${pkg.slug}`} className="text-sm text-primary hover:underline">
                        {pkg.name} package — {formatPrice(pkg.discountedPrice ?? pkg.price)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
