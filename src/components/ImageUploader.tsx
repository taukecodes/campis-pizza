"use client";

import React, { useRef, useState } from "react";
import { uploadImageFile } from "@/lib/api";
import { UploadIcon } from "@/components/Icons";

interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  shape?: "circle" | "banner";
  allowManualUrl?: boolean;
}

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function ImageUploader({
  label = "Profile Image (Optional)",
  value,
  onChange,
  helperText = "JPG, PNG, WEBP or GIF up to 5 MB",
  shape = "circle",
  allowManualUrl = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Unsupported file type. Please choose JPG, PNG, WEBP, or GIF.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError("File exceeds 5 MB limit. Please choose a smaller image.");
      e.target.value = "";
      return;
    }

    try {
      setUploading(true);
      const url = await uploadImageFile(file);
      onChange(url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Image upload failed.";
      setError(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-3.5 dark:border-stone-700 dark:bg-stone-900/50">
        {value ? (
          <img
            src={value}
            alt="Uploaded preview"
            className={
              shape === "circle"
                ? "h-16 w-16 shrink-0 rounded-full border-2 border-red-500/40 object-cover"
                : "h-20 w-28 shrink-0 rounded-xl border border-stone-300 object-cover dark:border-stone-700"
            }
          />
        ) : (
          <div
            className={`flex shrink-0 items-center justify-center border border-stone-200 bg-white text-stone-400 dark:border-stone-700 dark:bg-stone-800 ${
              shape === "circle" ? "h-16 w-16 rounded-full" : "h-20 w-28 rounded-xl"
            }`}
          >
            <UploadIcon className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileSelect}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {uploading
                ? "Uploading to ImgBB..."
                : value
                  ? "Change Image"
                  : "Upload Image"}
            </button>

            {value && !uploading && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setError("");
                }}
                className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Remove
              </button>
            )}
          </div>

          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            {helperText}
          </p>
        </div>
      </div>

      {allowManualUrl && (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL (https://...)"
          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        />
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
