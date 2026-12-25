export type CloudinaryImageFolder =
  | "profiles"
  | "instructors"
  | "courses"
  | "packages"
  | "blog"
  | "testimonials"
  | "site-assets";

export const MAX_IMAGE_UPLOAD_SIZE = 5 * 1024 * 1024;

export class ImageUploadValidationError extends Error {}

export async function validateImageFile(file: File) {
  if (!file.size || file.size > MAX_IMAGE_UPLOAD_SIZE) {
    throw new ImageUploadValidationError("Image must be larger than 0 bytes and no larger than 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let mimeType: string | null = null;
  let format: string | null = null;

  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    mimeType = "image/jpeg";
    format = "jpg";
  } else if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    mimeType = "image/png";
    format = "png";
  } else if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    mimeType = "image/webp";
    format = "webp";
  }

  if (!mimeType || !format || (file.type && file.type !== mimeType)) {
    throw new ImageUploadValidationError("Only valid JPG, PNG, or WEBP images can be uploaded.");
  }

  return { buffer, mimeType, format };
}
