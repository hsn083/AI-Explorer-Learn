import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import dbConnect from "@/lib/db";
import { Course } from "@/models";

export default async function InstructorHome() {
  const user = await getCurrentUser(["instructor"]);
  if (!user) redirect("/login?portal=instructor&next=%2Finstructor");

  await dbConnect();
  const courses = await Course.find({ instructor: user._id, isDeletionPending: { $ne: true } }).select("title slug").sort({ title: 1 }).lean();

  return (
    <div>
      <p className="text-sm font-medium text-primary">Instructor workspace</p>
      <h1 className="mt-1 text-3xl font-bold text-text">Welcome, {user.name}</h1>
      <p className="mt-2 text-slate-500">Your instructor account and course workspace.</p>

      <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><BookOpen size={21} /></span>
          <div>
            <h2 className="font-semibold text-text">Your courses</h2>
            <p className="text-sm text-slate-500">{courses.length} course{courses.length === 1 ? "" : "s"} in the public catalog are assigned to your name.</p>
          </div>
        </div>
        {courses.length > 0 ? (
          <ul className="mt-5 divide-y divide-slate-100">
            {courses.map((course) => (
              <li key={course.slug} className="flex items-center justify-between gap-4 py-3">
                <span className="text-sm font-medium text-text">{course.title}</span>
                <Link href={`/courses/${course.slug}`} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
                  View course <ArrowRight size={14} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            No catalog courses are currently assigned to your account name.
          </p>
        )}
      </section>
    </div>
  );
}
