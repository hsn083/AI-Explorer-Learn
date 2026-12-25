import "server-only";
import { randomUUID } from "crypto";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import type { CloudinaryImageFolder } from "@/lib/image-uploads";

export class CloudinaryConfigurationError extends Error {}
export class CloudinaryUploadError extends Error {
  constructor(readonly cause: unknown) {
    super("Cloudinary image upload failed.");
  }
}

function getCloudinaryConfiguration() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const missing = [
    !cloudName && "CLOUDINARY_CLOUD_NAME",
    !apiKey && "CLOUDINARY_API_KEY",
    !apiSecret && "CLOUDINARY_API_SECRET",
  ].filter(Boolean);

  if (!cloudName || !apiKey || !apiSecret) {
    throw new CloudinaryConfigurationError(
      `Cloudinary is not configured. Set ${missing.join(", ")} in the server environment.`
    );
  }

  return { cloudName, apiKey, apiSecret };
}

function getCloudinary() {
  const configuration = getCloudinaryConfiguration();
  cloudinary.config({ ...configuration, secure: true });
  return cloudinary;
}

export function createTestimonialVideoUploadSignature(uploaderId: string) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfiguration();
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "ai-explorer/testimonials";
  const publicId = `${uploaderId}-${randomUUID()}`;
  const allowedFormats = ["mp4", "webm", "ogg"];
  const params = { folder, public_id: publicId, timestamp, allowed_formats: allowedFormats };
  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    publicId,
    allowedFormats,
    signature: cloudinary.utils.api_sign_request(params, apiSecret),
  };
}

async function uploadBuffer(
  buffer: Buffer,
  folder: string,
  publicId: string,
  type: "upload" | "authenticated"
): Promise<UploadApiResponse> {
  const sdk = getCloudinary();
  return new Promise((resolve, reject) => {
    const stream = sdk.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
        type,
        overwrite: false,
        unique_filename: false,
        use_filename: false,
      },
      (error, result) => {
        if (error) {
          reject(new CloudinaryUploadError(error));
          return;
        }
        if (!result) {
          reject(new Error("Cloudinary returned no upload result."));
          return;
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export async function uploadPaymentProof(buffer: Buffer, studentId: string, orderId: string) {
  const publicId = `${studentId}-${orderId}-${randomUUID()}`;
  const result = await uploadBuffer(buffer, "ai-explorer/payment-proofs", publicId, "authenticated");
  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
  };
}

export async function uploadPublicImage(
  buffer: Buffer,
  folder: CloudinaryImageFolder,
  uploaderId: string
) {
  const publicId = `${uploaderId}-${randomUUID()}`;
  const result = await uploadBuffer(buffer, `ai-explorer/${folder}`, publicId, "upload");
  const url = getCloudinary().url(result.public_id, {
    secure: true,
    resource_type: "image",
    type: "upload",
    transformation: [{ width: 2000, height: 2000, crop: "limit", quality: "auto", fetch_format: "auto" }],
  });
  return { publicId: result.public_id, secureUrl: result.secure_url, url };
}

export async function deleteCloudinaryImage(
  publicId: string,
  type: "upload" | "authenticated" = "authenticated"
) {
  const result = await getCloudinary().uploader.destroy(publicId, {
    resource_type: "image",
    type,
    invalidate: true,
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary could not remove the uploaded image.");
  }
}

export function getAdminPaymentProofUrl(publicId: string) {
  return getCloudinary().url(publicId, {
    secure: true,
    resource_type: "image",
    type: "authenticated",
    sign_url: true,
    transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto" }],
  });
}
