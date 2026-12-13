import Link from "next/link";
import { PageShell, PageHeader } from "@/components/layout/PageShell";
import dbConnect from "@/lib/db";
import { User, Course } from "@/models";

export const dynamic = "force-dynamic";

export default async function InstructorsPage() {
  await dbConnect();
  const instructors = await User.find({
    role: "instructor",
    isActive: true,
    isSuspended: false,
  })
    .select("_id name profileImage biography expertise qualifications certificateImages")
    .sort({ name: 1 })
    .lean();
  const courses = instructors.length
    ? await Course.find({
      instructor: { $in: instructors.map(({ _id }) => _id) },
      isPublished: true,
      isArchived: { $ne: true },
      isDeletionPending: { $ne: true },
      visibility: "public",
    })
      .select("title instructor")
      .sort({ title: 1 })
      .lean()
    : [];
  const coursesByInstructor = new Map<string, string[]>();
  for (const course of courses) {
    const instructorId = String(course.instructor);
    const titles = coursesByInstructor.get(instructorId) || [];
    titles.push(course.title);
    coursesByInstructor.set(instructorId, titles);
  }

  return (
    <PageShell>
      <PageHeader title="Our Instructors" subtitle="Learn from practitioners who do this work every day." />
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
        {instructors.length === 0 ? (
          <p className="col-span-2 rounded-xl bg-white p-5 text-center text-xs text-slate-500 sm:p-8 sm:text-sm lg:col-span-3">
            No instructors are currently listed. Please check back soon.
          </p>
        ) : instructors.map((instructor) => (
          <Link href={`/instructors/${String(instructor._id)}`} key={String(instructor._id)} className="card block min-w-0 p-3 text-center transition-shadow hover:shadow-md sm:p-6">
            {instructor.profileImage ? (
              <img src={instructor.profileImage} alt={instructor.name} className="mx-auto mb-3 h-16 w-16 rounded-full object-cover sm:h-20 sm:w-20" />
            ) : (
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-white sm:h-16 sm:w-16 sm:text-2xl">
                {instructor.name.charAt(0)}
              </div>
            )}
            <h3 className="break-words text-sm font-bold text-text sm:text-base">{instructor.name}</h3>
            {instructor.biography && <p className="mt-2 break-words text-[10px] text-slate-500 sm:text-xs">{instructor.biography}</p>}
            {instructor.expertise?.length ? (
              <p className="mt-2 break-words text-[10px] text-primary sm:text-xs">{instructor.expertise.join(", ")}</p>
            ) : null}
            <p className="mt-1 break-words text-[10px] text-slate-500 sm:text-sm">
              {coursesByInstructor.get(String(instructor._id))?.join(", ") || "Courses coming soon"}
            </p>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
