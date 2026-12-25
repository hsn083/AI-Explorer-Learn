import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { CloudinaryConfigurationError, createTestimonialVideoUploadSignature } from "@/lib/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  try {
    const upload = createTestimonialVideoUploadSignature(String(auth.user._id));
    return NextResponse.json({ success: true, upload });
  } catch (error) {
    if (error instanceof CloudinaryConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Create testimonial video upload signature error:", error);
    return NextResponse.json({ error: "Could not prepare the video upload." }, { status: 500 });
  }
}
