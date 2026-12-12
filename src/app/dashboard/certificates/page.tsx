"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/lib/useSummary";
import { LoadingBox, ErrorBox, EmptyBox } from "@/components/dashboard/State";

export default function CertificatesPage() {
  const { data, loading, error } = useSummary();
  if (loading) return <LoadingBox />;
  if (error || !data) return <ErrorBox message={error || "Could not load certificates"} />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-text mb-6">My Certificates</h1>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <h2 className="font-semibold text-text">Earned Certificates</h2>
          <p className="text-slate-500 text-sm">{data.certificates.length} certificate{data.certificates.length === 1 ? "" : "s"}</p>
        </div>
        <Button variant="outline" size="sm" asChild><Link href="/student">Back to Dashboard</Link></Button>
      </div>

      {data.certificates.length === 0 ? (
        <EmptyBox title="No certificates yet" hint="Complete a course to earn your certificate." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
          {data.certificates.map((c) => (
            <Card key={c._id} className="min-w-0 border-primary/20">
              <CardHeader>
                <CardTitle className="break-words text-base sm:text-lg">{c.courseName}</CardTitle>
                <CardDescription className="text-sm">By {c.instructorName} · Completed {new Date(c.completionDate).toLocaleDateString()}</CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0 text-center">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 mx-auto flex items-center justify-center mb-3">
                  <span className="text-primary text-lg font-bold">AI</span>
                </div>
                <code className="bg-slate-100 px-2 rounded text-sm">{c.certificateId}</code>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Button size="sm" asChild>
                    <a href={c.certificateUrl || `/api/student/certificates/${encodeURIComponent(c.certificateId)}/download`} target="_blank" rel="noreferrer">Open / print certificate</a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/verify-certificate/${encodeURIComponent(c.certificateId)}`} target="_blank">Verify certificate</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
