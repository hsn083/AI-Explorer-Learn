import fs from "fs/promises";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Payment } from "@/models";
import { CloudinaryConfigurationError, getAdminPaymentProofUrl } from "@/lib/cloudinary";
import { getPaymentProofPath } from "@/lib/payment-proof";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { paymentId: string } }
) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  if (!mongoose.Types.ObjectId.isValid(params.paymentId)) {
    return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
  }
  await dbConnect();
  const payment = await Payment.findById(params.paymentId)
    .select("proofFileName proofMimeType proofPublicId");
  if (!payment || (!payment.proofFileName && !payment.proofPublicId)) {
    return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
  }

  try {
    if (payment.proofPublicId) {
      const cloudinaryResponse = await fetch(getAdminPaymentProofUrl(payment.proofPublicId), {
        cache: "no-store",
      });
      if (!cloudinaryResponse.ok || !cloudinaryResponse.body) {
        return NextResponse.json({ error: "Payment proof file is unavailable." }, { status: 502 });
      }
      const contentType = cloudinaryResponse.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        return NextResponse.json({ error: "Payment proof file is not a valid image." }, { status: 502 });
      }
      return new NextResponse(cloudinaryResponse.body, {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
        },
      });
    }

    if (!payment.proofFileName) {
      return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
    }
    const file = await fs.readFile(getPaymentProofPath(payment.proofFileName));
    return new NextResponse(file, {
      headers: {
        "Content-Type": payment.proofMimeType || "application/octet-stream",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    if (error instanceof CloudinaryConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json({ error: "Payment proof file is unavailable." }, { status: 404 });
    }
    console.error("Read payment proof error:", error);
    return NextResponse.json({ error: "Could not retrieve payment proof." }, { status: 500 });
  }
}
