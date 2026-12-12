import { redirect } from "next/navigation";

export default function PaymentFlowPage({
  searchParams,
}: {
  searchParams: { course?: string | string[]; package?: string | string[] };
}) {
  const course = typeof searchParams.course === "string" ? searchParams.course : null;
  const packageSlug = typeof searchParams.package === "string" ? searchParams.package : null;

  if (course) redirect(`/courses/${encodeURIComponent(course)}`);
  if (packageSlug) redirect(`/checkout?package=${encodeURIComponent(packageSlug)}`);
  redirect("/packages");
}
