import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { CloudinaryConfigurationError, CloudinaryUploadError, uploadPublicImage } from "@/lib/cloudinary";
import { ImageUploadValidationError, validateImageFile, type CloudinaryImageFolder } from "@/lib/image-uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const folders = new Set<CloudinaryImageFolder>([
  "profiles",
  "instructors",
  "courses",
  "packages",
  "blog",
  "testimonials",
  "site-assets",
]);

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  try {
    const form = await req.formData();
    const folderValue = String(form.get("folder") || "");
    const fileValue = form.get("file");
    if (!folders.has(folderValue as CloudinaryImageFolder)) {
      return NextResponse.json({ error: "Choose an approved image category." }, { status: 400 });
    }

    const folder = folderValue as CloudinaryImageFolder;
    const isAdmin = auth.user.role === "admin" || auth.user.role === "super_admin";
    const isInstructor = auth.user.role === "instructor";
    const mayUpload =
      folder === "profiles" ||
      (folder === "instructors" && (isAdmin || isInstructor)) ||
      (folder === "courses" && isAdmin) ||
      isAdmin;
    if (!mayUpload) return NextResponse.json({ error: "You are not allowed to upload images to this category." }, { status: 403 });
    if (!fileValue || typeof fileValue === "string" || !("arrayBuffer" in fileValue)) {
      return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    }

    const image = await validateImageFile(fileValue as File);
    const result = await uploadPublicImage(
      image.buffer,
      folder,
      `${String(auth.user._id)}-${randomUUID()}`
    );

    return NextResponse.json({
      success: true,
      publicId: result.publicId,
      url: result.url,
    });
  } catch (error) {
    if (error instanceof ImageUploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof CloudinaryConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof CloudinaryUploadError) {
      console.error("Cloudinary image upload failed:", error.cause);
      return NextResponse.json({ error: "Cloudinary image upload failed. Check the server credentials and try again." }, { status: 502 });
    }
    console.error("Cloudinary image upload error:", error);
    return NextResponse.json({ error: "Could not upload this image. Please try again." }, { status: 502 });
  }
}
