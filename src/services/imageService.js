import { optimizeCloudinaryImage } from "../utils/images";

/*
 * Incident photo storage.
 *
 * Images go to Cloudinary rather than Firebase Storage because Cloudinary's
 * delivery URLs carry transformation parameters (see optimizeCloudinaryImage),
 * so one upload serves an appropriately sized, modern-format image to every
 * device instead of pushing a full-resolution photo down a phone connection.
 *
 * Uploads are unsigned: the preset is configured in the Cloudinary dashboard
 * to accept only images under a size cap. No API secret is ever shipped to the
 * browser — an unsigned preset is the only credential involved.
 */
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/**
 * Uploads one image and returns a delivery URL already optimised for the web.
 * Throws with a user-presentable message on any failure.
 */
export async function uploadIncidentImage(file, { width = 1200 } = {}) {
  if (!file) return null;

  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      "Image uploads are not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET."
    );
  }

  // Validated client-side for fast feedback; the upload preset enforces the
  // same limits server-side, because a client check alone can be bypassed.
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Please choose a JPG, PNG, WEBP or GIF image.");
  }

  if (file.size > MAX_BYTES) {
    throw new Error("That image is larger than 8 MB. Please choose a smaller file.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: "POST",
      body,
    });
  } catch {
    // fetch() only rejects on network failure, not on HTTP error status.
    throw new Error("Image upload failed. Check your connection and try again.");
  }

  const result = await response.json().catch(() => ({}));

  // The original code skipped this check, so a rejected upload produced an
  // `undefined` URL and the incident saved silently without its photo.
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || "Image upload failed. Please try again.");
  }

  return optimizeCloudinaryImage(result.secure_url, width);
}

/** Uploads several images, preserving order. Any single failure fails the batch. */
export async function uploadIncidentImages(files, options) {
  return Promise.all(Array.from(files || []).map((file) => uploadIncidentImage(file, options)));
}
