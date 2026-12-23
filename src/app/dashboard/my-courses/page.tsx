"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { apiFetch, readApiResponse } from "@/lib/api-response";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Thumbnail } from "@/components/ui/thumbnail";
import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox, EmptyBox } from "@/components/dashboard/State";

export default function MyCoursesPage() {
  const { data, loading, error } = useSummary();
  const router = useRouter();
  const [retakingCourseId, setRetakingCourseId] = useState("");
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load courses"} />;

  const active = data.enrollments.filter((e) => e.status === "active");
  const completed = data.enrollments.filter((e) => e.status === "completed");

  const retakeCourse = async (courseId?: string) => {
    if (!courseId) return;
    setRetakingCourseId(courseId);
    try {
      const response = await apiFetch(`/api/student/courses/${courseId}/retake`, { method: "POST" });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Could not retake this course.");
      toast.success("Course restarted. Your progress has been reset.");
      router.push(`/dashboard/my-courses/${courseId}`);
    } catch (retakeError) {
      toast.error(retakeError instanceof Error ? retakeError.message : "Could not retake this course.");
      setRetakingCourseId("");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">My Courses</h1>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <h2 className="font-semibold text-text">Active Courses</h2>
          <p className="text-slate-500 text-sm">{active.length} currently in progress</p>
        </div>
        <Button variant="outline" size="sm" asChild><Link href="/courses">View All Courses</Link></Button>
      </div>

      {data.enrollments.length === 0 ? (
        <EmptyBox title="No courses yet" hint="Buy a package or course and it will appear here once your payment is approved." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
          {active.map((e) => (
            <Card key={e._id} className="min-w-0">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="break-words text-sm sm:text-lg">{e.course?.title}</CardTitle>
                <CardDescription className="break-words text-[10px] sm:text-sm">{e.course?.category?.name} · {e.course?.level}</CardDescription>
              </CardHeader>
              <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
                {e.course?.thumbnail && <Thumbnail src={e.course.thumbnail} alt={e.course.title} width={240} height={130} className="mb-3 sm:mb-4" />}
                <p className="break-words text-[11px] text-slate-600 sm:text-sm">{e.lessonsCompleted} of {e.totalLessons || e.course?.totalLessons} lessons completed</p>
                <div className="mt-3 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${e.progressPercent}%` }} />
                </div>
                <p className="text-xs mt-1 text-slate-500">{e.progressPercent}% complete</p>
                <Button variant="outline" size="sm" fullWidth className="mt-3 min-h-11 sm:mt-4" asChild>
                  <Link href={`/dashboard/my-courses/${e.course?._id}`}>Continue</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {completed.length > 0 && (
        <div className="mt-8 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="font-semibold text-text mb-4">Completed Courses</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {completed.map((e) => (
              <div key={e._id} className="bg-slate-50 rounded-xl p-4 text-center">
                {e.course?.thumbnail && <Thumbnail src={e.course.thumbnail} alt={e.course.title} width={80} height={53} className="mx-auto" />}
                <h3 className="mt-2 font-medium text-text text-sm">{e.course?.title}</h3>
                <p className="text-xs text-slate-500">{e.lessonsCompleted}/{e.totalLessons} lessons</p>
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  className="mt-3"
                  disabled={Boolean(retakingCourseId)}
                  onClick={() => void retakeCourse(e.course?._id)}
                >
                  {retakingCourseId === e.course?._id ? "Preparing..." : "Retake Course"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
