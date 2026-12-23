import type { MetadataRoute } from "next";
import dbConnect from "@/lib/db";
import { Course, Package } from "@/models";
import { SITE_URL } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await dbConnect();
  const [courses, packages] = await Promise.all([
    Course.find({
      $or: [{ isPublished: true }, { isComingSoon: true }],
      isArchived: { $ne: true },
      isDeletionPending: { $ne: true },
    }).select("slug updatedAt").lean(),
    Package.find({ isPublished: true }).select("slug updatedAt").lean(),
  ]);

  const staticPaths = [
    "",
    "/courses",
    "/packages",
    "/about",
    "/contact",
    "/instructors",
    "/affiliate",
    "/privacy",
    "/terms",
    "/refund",
  ];
  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: new URL(path, `${SITE_URL}/`).toString(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/courses" || path === "/packages" ? 0.9 : 0.5,
  }));

  return [
    ...staticEntries,
    ...courses.map((course) => ({
      url: new URL(`/courses/${encodeURIComponent(course.slug)}`, SITE_URL).toString(),
      lastModified: course.updatedAt || new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...packages.map((pkg) => ({
      url: new URL(`/packages/${encodeURIComponent(pkg.slug)}`, SITE_URL).toString(),
      lastModified: pkg.updatedAt || new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
