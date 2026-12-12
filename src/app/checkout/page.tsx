import { notFound, redirect } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { PurchaseConfirmation } from "@/components/checkout/PurchaseConfirmation";
import { getCurrentUser } from "@/lib/auth";
import dbConnect from "@/lib/db";
import { Course, Package } from "@/models";
import { getRoleHome } from "@/lib/role-routing";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: { course?: string; package?: string };
}) {
  const courseSlug = searchParams.course;
  const packageSlug = searchParams.package;
  if (courseSlug && !packageSlug) redirect(`/courses/${encodeURIComponent(courseSlug)}`);
  if (!packageSlug || courseSlug) notFound();

  const nextPath = `/checkout?package=${encodeURIComponent(packageSlug)}`;
  const user = await getCurrentUser();
  if (!user) redirect(`/register?next=${encodeURIComponent(nextPath)}`);
  if (user.role !== "student") redirect(getRoleHome(user.role));

  await dbConnect();
  const pkg = await Package.findOne({ slug: packageSlug, isPublished: true })
    .select("slug name price discountedPrice description includedCourses")
    .lean();
  if (!pkg) notFound();

  if (pkg?.includedCourses?.length) {
    const refs = pkg.includedCourses;
    const ids = refs.filter((ref) => /^[a-f\d]{24}$/i.test(ref));
    const slugs = refs.filter((ref) => !/^[a-f\d]{24}$/i.test(ref));
    const hasUnavailableCourse = await Course.exists({
      $and: [
        { $or: [{ isArchived: true }, { isDeletionPending: true }] },
        { $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }] },
      ],
    });
    if (hasUnavailableCourse) notFound();
  }

  const item = {
    slug: pkg.slug,
    name: pkg.name,
    price: pkg.discountedPrice ?? pkg.price,
    description: pkg.description,
  };

  return (
    <PageShell>
      <PurchaseConfirmation item={item} />
    </PageShell>
  );
}
