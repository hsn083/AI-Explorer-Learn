"use client";

import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox, EmptyBox } from "@/components/dashboard/State";

export default function ProgressPage() {
  const { data, loading, error } = useSummary();
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load progress"} />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">Learning Progress</h1>
      {data.enrollments.length === 0 ? (
        <EmptyBox title="Nothing to track yet" hint="Enroll in a course to start tracking your progress." />
      ) : (
        <div className="space-y-4">
          {data.enrollments.map((e) => (
            <div key={e._id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
              <div className="flex justify-between mb-2">
                <span className="font-medium text-text">{e.course?.title}</span>
                <span className="text-sm text-slate-500">{e.progressPercent}%</span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${e.progressPercent}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
