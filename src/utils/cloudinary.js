const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const MAX_INLINE_FILE_SIZE = 500 * 1024; // 500 KB (Firestore doc limit is 1 MiB)
export const MAX_CLOUD_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const isCloudinaryConfigured = Boolean(
  CLOUD_NAME &&
  UPLOAD_PRESET &&
  !CLOUD_NAME.includes("your_") &&
  !UPLOAD_PRESET.includes("your_")
);

export function getMaxUploadSize() {
  return isCloudinaryConfigured ? MAX_CLOUD_FILE_SIZE : MAX_INLINE_FILE_SIZE;
}

/**
 * Uploads an image or PDF to Cloudinary using an unsigned upload preset
 * (endpoint /auto/upload supports both images and PDFs).
 * Falls back to local Data URL when Cloudinary env vars are not set.
 */
export function uploadToCloudinary(file, folder, onProgress) {
  if (!isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      if (file.size > MAX_INLINE_FILE_SIZE) {
        reject(
          new Error(
            "Without Cloudinary env vars, each file must be 500 KB or smaller."
          )
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        onProgress?.(100);
        resolve(reader.result);
      };
      reader.onerror = () => reject(new Error("Failed to read file."));
      onProgress?.(50);
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);
    if (folder) {
      formData.append("folder", folder);
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) {
          onProgress?.(100);
          resolve(res.secure_url);
        } else {
          reject(new Error(res?.error?.message || "Cloudinary upload failed."));
        }
      } catch {
        reject(new Error("Invalid response from Cloudinary."));
      }
    };

    xhr.onerror = () => reject(new Error("Network error while uploading to Cloudinary."));
    xhr.send(formData);
  });
}
