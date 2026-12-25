"use client";

import { useRef, useState } from "react";
import { apiFetch, readApiResponse } from "@/lib/api-response";

const MAX_VIDEO_SIZE = 100 * 1024 * 1024;
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/ogg"];

interface VideoUploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string[];
  signature: string;
}

export function VideoUploadField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const upload = async (file: File) => {
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setError("Choose an MP4, WebM, or OGG video.");
      return;
    }
    if (!file.size || file.size > MAX_VIDEO_SIZE) {
      setError("Video must be larger than 0 bytes and no larger than 100 MB.");
      return;
    }

    setError("");
    setProgress(0);
    setUploading(true);
    try {
      const signatureResponse = await apiFetch("/api/media/testimonial-video-signature", { method: "POST" });
      const signatureData = await readApiResponse<{ upload?: VideoUploadSignature; error?: string }>(signatureResponse);
      if (!signatureResponse.ok || !signatureData.upload) {
        throw new Error(signatureData.error || "Could not prepare the video upload.");
      }
      const uploadDetails = signatureData.upload;
      const body = new FormData();
      body.set("api_key", uploadDetails.apiKey);
      body.set("timestamp", String(uploadDetails.timestamp));
      body.set("folder", uploadDetails.folder);
      body.set("public_id", uploadDetails.publicId);
      body.set("allowed_formats", uploadDetails.allowedFormats.join(","));
      body.set("signature", uploadDetails.signature);
      body.set("file", file);

      const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(uploadDetails.cloudName)}/video/upload`;
      await new Promise<void>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", url);
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100));
        };
        request.onload = () => {
          let data: { secure_url?: string; error?: { message?: string } };
          try {
            data = JSON.parse(request.responseText);
          } catch {
            reject(new Error("The video upload returned an invalid response."));
            return;
          }
          if (request.status < 200 || request.status >= 300 || !data.secure_url) {
            reject(new Error(data.error?.message || "Could not upload this video."));
            return;
          }
          onChange(data.secure_url);
          setProgress(100);
          resolve();
        };
        request.onerror = () => reject(new Error("Video upload failed. Check your connection and try again."));
        request.onabort = () => reject(new Error("Video upload was cancelled."));
        request.send(body);
      });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload this video.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid content-start gap-2 text-sm font-medium text-slate-700">
      <label>
        Upload review video (MP4, WebM, OGG; max 100 MB)
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/ogg,.mp4,.webm,.ogg"
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
          className="mt-1 block w-full rounded-xl border border-slate-200 p-2 text-sm"
        />
      </label>
      {uploading && (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">Uploading: {progress}%</p>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      {value && (
        <div className="flex flex-wrap items-center gap-3">
          <video src={value} controls preload="metadata" className="aspect-video w-48 rounded-lg bg-slate-950 object-contain" />
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              onChange("");
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
          >
            Remove video
          </button>
        </div>
      )}
    </div>
  );
}
