import dbConnect from "@/lib/db";
import { Certificate } from "@/models";

export const dynamic = "force-dynamic";

export default async function VerifyCertificatePage({ params }: { params: { certificateId: string } }) {
  await dbConnect();
  const certificate = await Certificate.findOne({
    certificateId: params.certificateId,
    isRevoked: false,
  }).select("certificateId studentName courseName instructorName completionDate").lean();

  return (
    <main className="mx-auto my-16 max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      {certificate ? (
        <>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Verified certificate</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Certificate verified</h1>
          <dl className="mt-6 grid gap-4 text-sm">
            <div><dt className="text-slate-500">Student</dt><dd className="font-medium text-slate-900">{certificate.studentName}</dd></div>
            <div><dt className="text-slate-500">Course</dt><dd className="font-medium text-slate-900">{certificate.courseName}</dd></div>
            <div><dt className="text-slate-500">Instructor</dt><dd className="font-medium text-slate-900">{certificate.instructorName}</dd></div>
            <div><dt className="text-slate-500">Completed</dt><dd className="font-medium text-slate-900">{new Date(certificate.completionDate).toLocaleDateString()}</dd></div>
            <div><dt className="text-slate-500">Certificate ID</dt><dd className="font-mono font-medium text-slate-900">{certificate.certificateId}</dd></div>
          </dl>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">Not verified</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Certificate not found</h1>
          <p className="mt-3 text-slate-600">This certificate ID is invalid or the certificate has been revoked.</p>
        </>
      )}
    </main>
  );
}
