import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Certificate } from "@/models";

export const dynamic = "force-dynamic";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] || character);
}

export async function GET(_req: Request, { params }: { params: { certificateId: string } }) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const certificate = await Certificate.findOne({
    certificateId: params.certificateId,
    user: auth.user._id,
    isRevoked: false,
  }).lean();
  if (!certificate) return NextResponse.json({ error: "Certificate not found." }, { status: 404 });

  const name = escapeHtml(certificate.studentName);
  const course = escapeHtml(certificate.courseName);
  const instructor = escapeHtml(certificate.instructorName);
  const id = escapeHtml(certificate.certificateId);
  const date = escapeHtml(new Date(certificate.completionDate).toLocaleDateString());
  const verifyUrl = escapeHtml(certificate.verificationUrl);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Certificate ${id}</title><style>
    *{box-sizing:border-box}body{margin:0;padding:32px;background:#f1f5f9;font-family:Georgia,serif;color:#172554}.certificate{max-width:1000px;min-height:680px;margin:auto;padding:64px;border:12px double #2563eb;background:#fff;text-align:center;display:flex;flex-direction:column;justify-content:center}.brand{font:700 18px Arial,sans-serif;letter-spacing:.25em;color:#2563eb}.eyebrow{margin-top:48px;font:600 14px Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase}.title{font-size:52px;margin:12px 0}.name{font-size:38px;color:#1d4ed8;border-bottom:1px solid #cbd5e1;padding:12px 0}.course{font-size:26px;margin:12px 0 32px}.details{font:14px Arial,sans-serif;color:#475569}.verify{margin-top:42px;font:12px Arial,sans-serif;overflow-wrap:anywhere;color:#475569}@media print{body{padding:0;background:#fff}.certificate{max-width:none;min-height:100vh;border-width:10px}}
  </style></head><body><main class="certificate"><div class="brand">AI EXPLORER</div><div class="eyebrow">Certificate of Completion</div><h1 class="title">This certifies that</h1><div class="name">${name}</div><p class="course">has successfully completed <strong>${course}</strong></p><p class="details">Instructor: ${instructor}<br>Completion date: ${date}<br>Certificate ID: ${id}</p><p class="verify">Verify this certificate: ${verifyUrl}</p></main><script>window.print()</script></body></html>`;
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="certificate-${certificate.certificateId}.html"`,
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
