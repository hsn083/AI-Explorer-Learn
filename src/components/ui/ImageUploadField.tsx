"use client";

import { useRef, useState } from "react";
import type { CloudinaryImageFolder } from "@/lib/image-uploads";

interface ImageUploadFieldProps {
  label: string;
  folder: CloudinaryImageFolder;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}

export function ImageUploadField({ label, folder, value, onChange, required = false }: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = (file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (!file.size || file.size > 5 * 1024 * 1024) {
      setError("Image must be no larger than 5 MB.");
      return;
    }

    setError("");
    setProgress(0);
    setUploading(true);
    const body = new FormData();
    body.set("folder", folder);
    body.set("file", file);

    const request = new XMLHttpRequest();
    request.open("POST", "/api/media/images");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      let data: { error?: string; url?: string };
      try {
        data = JSON.parse(request.responseText);
      } catch {
        setError("The image upload returned an invalid response.");
        setUploading(false);
        return;
      }
      if (request.status < 200 || request.status >= 300 || !data.url) {
        setError(data.error || "Could not upload this image.");
      } else {
        onChange(data.url);
        setProgress(100);
      }
      setUploading(false);
    };
    request.onerror = () => {
      setError("Image upload failed. Check your connection and try again.");
      setUploading(false);
    };
    request.onabort = () => setUploading(false);
    request.send(body);
  };

  return (
    <div className="grid gap-2 text-sm font-medium text-slate-700">
      <label>
        {label} URL{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
        <input
          type="text"
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2"
        />
      </label>
      <label>
        Upload image (JPG, PNG, WEBP; max 5 MB)
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          disabled={uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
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
        <div className="flex items-center gap-3">
          <img src={value} alt={`${label} preview`} loading="lazy" className="h-16 w-24 rounded-lg border border-slate-200 bg-white object-contain" />
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              onChange("");
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
          >
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}
