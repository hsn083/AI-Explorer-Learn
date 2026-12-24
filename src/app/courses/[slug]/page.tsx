import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { FreePreviewLessons, type FreePreviewModule } from "@/components/courses/FreePreviewLessons";
import { formatPrice } from "@/lib/catalog-helpers";
import dbConnect from "@/lib/db";
import { Course, Lesson, Module, Package } from "@/models";
import { SITE_URL } from "@/lib/site-url";
import { extractYoutubeVideoId, isYoutubeVideoId } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  await dbConnect();
  const course = await Course.findOne({
    slug: params.slug,
    $or: [{ isPublished: true }, { isComingSoon: true }],
    isArchived: { $ne: true },
    isDeletionPending: { $ne: true },
  }).select("slug title description shortDescription thumbnail").lean();
  if (!course) return {};

  const description = (course.shortDescription || course.description).replace(/\s+/g, " ").slice(0, 160);
  const canonical = `/courses/${encodeURIComponent(course.slug)}`;
  return {
    title: course.title,
    description,
    alternates: { canonical },
    openGraph: {
      title: course.title,
      description,
      url: new URL(canonical, SITE_URL).toString(),
      type: "website",
      ...(course.thumbnail ? { images: [course.thumbnail] } : {}),
    },
    twitter: {
      card: course.thumbnail ? "summary_large_image" : "summary",
      title: course.title,
      description,
      ...(course.thumbnail ? { images: [course.thumbnail] } : {}),
    },
  };
}

export default async function CourseDetailPage({ params }: { params: { slug: string } }) {
  await dbConnect();
  const course = await Course.findOne({
    slug: params.slug,
    $or: [{ isPublished: true }, { isComingSoon: true }],
    isArchived: { $ne: true },
    isDeletionPending: { $ne: true },
  })
    .select("_id slug title description shortDescription thumbnail totalLessons duration level category instructor isComingSoon isPublished isArchived visibility")
    .populate("category", "name")
    .populate("instructor", "name")
    .lean();
  if (!course) notFound();

  const inPackages = await Package.find({
    isPublished: true,
    includedCourses: { $in: [course.slug, String(course._id)] },
  }).select("name slug price discountedPrice").lean();
  let previewModules: FreePreviewModule[] = [];
  if (
    course.isPublished &&
    !course.isArchived &&
    (!course.visibility || course.visibility === "public")
  ) {
    const modules = await Module.find({ course: course._id, isVisible: true })
      .sort({ order: 1 })
      .select("_id title order")
      .lean();
    const lessons = modules.length
      ? await Lesson.find({
          course: course._id,
          module: { $in: modules.map((module) => module._id) },
          isPublished: true,
          isPreview: true,
        })
          .sort({ module: 1, order: 1 })
          .select("_id module title description richTextContent duration videoUrl youtubeVideoId videoProvider providerVideoId")
          .lean()
      : [];
    previewModules = modules
      .map((module) => ({
        _id: String(module._id),
        title: module.title,
        lessons: lessons
          .filter((lesson) => String(lesson.module) === String(module._id))
          .map((lesson) => ({
            _id: String(lesson._id),
            title: lesson.title,
            description: lesson.description,
            richTextContent: lesson.richTextContent,
            duration: lesson.duration,
            youtubeVideoId: isYoutubeVideoId(lesson.youtubeVideoId)
              ? lesson.youtubeVideoId
              : lesson.videoProvider === "youtube" && isYoutubeVideoId(lesson.providerVideoId)
                ? lesson.providerVideoId
                : extractYoutubeVideoId(lesson.videoUrl || "") || undefined,
          })),
      }))
      .filter((module) => module.lessons.length > 0);
  }
  const categoryName = (course.category as { name?: string } | null)?.name || "Course";
  const instructorName = (course.instructor as { name?: string } | null)?.name || "AI Explorer";
  const courseStructuredData = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.shortDescription || course.description,
    provider: { "@type": "Organization", name: "AI Explorer", sameAs: SITE_URL },
    url: new URL(`/courses/${encodeURIComponent(course.slug)}`, SITE_URL).toString(),
    courseMode: "online",
  };
  const safeCourseStructuredData = JSON.stringify(courseStructuredData).replace(/</g, "\\u003c");

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeCourseStructuredData }} />
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <nav className="mb-6 flex items-center gap-2 text-sm text-slate-500">
            <Link href="/courses" className="hover:text-primary">Courses</Link>
            <span>/</span>
            <span className="text-text">{course.title}</span>
          </nav>
          <img src={course.thumbnail} alt={course.title} className="mb-6 h-72 w-full rounded-3xl object-cover" />
          <span className="badge bg-primary/10 uppercase tracking-wider text-primary">{categoryName}</span>
          {course.isComingSoon && <span className="ml-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Coming Soon</span>}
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
      <FreePreviewLessons modules={previewModules} />
    </PageShell>
  );
}
