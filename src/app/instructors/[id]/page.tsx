import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import { PageShell, PageHeader } from "@/components/layout/PageShell";
import dbConnect from "@/lib/db";
import { Course, User } from "@/models";

export const dynamic = "force-dynamic";

export default async function InstructorDetailPage({ params }: { params: { id: string } }) {
  if (!isValidObjectId(params.id)) notFound();
  await dbConnect();

  const instructor = await User.findOne({
    _id: params.id,
    role: "instructor",
    isActive: true,
    isSuspended: false,
  })
    .select("_id name profileImage biography expertise certificates qualifications certificateImages")
    .lean();
  if (!instructor) notFound();

  const courses = await Course.find({
    instructor: instructor._id,
    isPublished: true,
    isArchived: { $ne: true },
    isDeletionPending: { $ne: true },
    visibility: "public",
  })
    .select("title slug thumbnail")
    .sort({ title: 1 })
    .lean();

  const qualifications = instructor.qualifications?.length
    ? instructor.qualifications
    : instructor.certificates || [];

  return (
    <PageShell>
      <PageHeader title={instructor.name} subtitle="Instructor profile, qualifications, and achievements." />
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-7">
          <h2 className="text-xl font-bold text-text">Achievements & certificates</h2>
          {instructor.certificateImages?.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {instructor.certificateImages.map((url, index) => (
                <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-slate-200">
                  <img src={url} alt={`${instructor.name} certificate ${index + 1}`} className="h-52 w-full object-contain bg-slate-50" />
                </a>
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm text-slate-500">No certificate images have been added yet.</p>
          )}
        </section>

        <section className="card p-5 sm:p-7">
          <div className="flex items-center gap-4">
            {instructor.profileImage ? (
              <img src={instructor.profileImage} alt={instructor.name} className="h-24 w-24 rounded-full object-cover" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-3xl font-bold text-white">
                {instructor.name.charAt(0)}
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-text">Qualifications & profile</h2>
              {instructor.expertise?.length ? (
                <p className="mt-1 text-sm text-primary">{instructor.expertise.join(", ")}</p>
              ) : null}
            </div>
          </div>
          {instructor.biography && <p className="mt-5 text-sm leading-7 text-slate-600">{instructor.biography}</p>}
          {qualifications.length ? (
            <div className="mt-5">
              <h3 className="font-semibold text-text">Qualifications</h3>
              <ul className="mt-2 space-y-2 text-sm text-slate-600">
                {qualifications.map((qualification, index) => <li key={`${qualification}-${index}`}>• {qualification}</li>)}
              </ul>
            </div>
          ) : (
            <p className="mt-5 text-sm text-slate-500">No qualifications have been added yet.</p>
          )}
          {courses.length ? (
            <div className="mt-6">
              <h3 className="font-semibold text-text">Courses</h3>
              <ul className="mt-2 space-y-2 text-sm text-primary">
                {courses.map((course) => <li key={String(course._id)}><a href={`/courses/${course.slug}`} className="hover:underline">{course.title}</a></li>)}
              </ul>
            </div>
          ) : null}
        </section>
      </div>
    </PageShell>
  );
}
