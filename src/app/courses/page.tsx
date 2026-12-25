"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageShell } from "@/components/layout/PageShell";

interface PublicCourse {
  _id: string;
  slug: string;
  title: string;
  thumbnail: string;
  level: string;
  totalLessons: number;
  averageRating: number;
  isComingSoon?: boolean;
  category?: { name: string };
  instructor?: { name: string };
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [category, setCategory] = useState("All Categories");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/courses")
      .then(async (response) => {
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.error || "Could not load courses.");
        setCourses(data.courses || []);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load courses."))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ["All Categories", ...Array.from(new Set(courses.map((course) => course.category?.name).filter(Boolean) as string[]))],
    [courses]
  );

  const visibleCourses = useMemo(() => {
    const list = category === categories[0] ? [...courses] : courses.filter((course) => course.category?.name === category);
    if (sort === "rating") list.sort((a, b) => b.averageRating - a.averageRating);
    return list;
  }, [category, sort, courses, categories]);
  const comingSoonCourses = visibleCourses.filter((course) => course.isComingSoon);
  const availableCourses = visibleCourses.filter((course) => !course.isComingSoon);

  const selectClass =
    "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 sm:px-4 sm:text-sm";

  return (
    <PageShell>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between md:items-end mb-10 gap-4">
          <PageHeaderLeft />
          <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto">
            <select className={selectClass} value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select className={selectClass} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Sort by: Newest</option>
              <option value="rating">Sort by: Rating</option>
            </select>
          </div>
        </div>

        {loading && <p className="py-12 text-center text-sm text-slate-500">Loading courses...</p>}
        {!loading && error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {!loading && !error && visibleCourses.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No courses are available.</p>}
        {!loading && !error && [
          { title: "Available Courses", courses: availableCourses },
          { title: "Coming Soon", courses: comingSoonCourses },
        ].filter((group) => group.courses.length > 0).map((group) => (
          <section key={group.title} className="mb-10">
            <h2 className="mb-4 text-xl font-bold text-text">{group.title}</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {group.courses.map((course) => (
                <div key={course.slug} className="card flex min-w-0 flex-col">
                  <Link href={`/courses/${course.slug}`}>
                    <img src={course.thumbnail} alt={course.title} className="aspect-video h-auto w-full object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-5">
                    <div className="mb-2 flex flex-wrap gap-2">
                      <span className="badge max-w-full whitespace-normal break-words bg-primary/10 uppercase tracking-wider text-primary">{course.category?.name || "Course"}</span>
                      {course.isComingSoon && <span className="badge bg-amber-100 text-amber-800">Coming Soon</span>}
                    </div>
                    <Link href={`/courses/${course.slug}`} className="min-w-0">
                      <h3 className="mb-2 break-words text-base font-bold text-text transition-colors hover:text-primary sm:text-lg">{course.title}</h3>
                    </Link>
                    <p className="mb-4 min-h-10 break-words text-[11px] text-slate-500 sm:text-xs">
                      By {course.instructor?.name || "AI Explorer"} · {course.totalLessons} lessons · ★ {course.averageRating || 5}
                    </p>
                    <div className="mt-auto flex justify-end pt-2">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-blue-600 sm:px-4 sm:text-sm"
                      >
                        View Course
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageShell>
  );
}

function PageHeaderLeft() {
  return (
    <div>
      <h1 className="text-3xl font-bold text-text">All Courses</h1>
      <p className="text-slate-600">Explore our complete course catalog.</p>
    </div>
  );
}
