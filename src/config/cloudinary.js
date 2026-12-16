import { v2 as cloudinary } from "cloudinary";

function syncCloudinaryConfig() {
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({ secure: true });
    return true;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return false;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  return true;
}

export function isCloudinaryConfigured() {
  return syncCloudinaryConfig();
}

export function ensureCloudinaryConfigured() {
  if (!syncCloudinaryConfig()) {
    const error = new Error(
      "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to backend/.env."
    );
    error.statusCode = 503;
    throw error;
  }
}

export function uploadImageBuffer(buffer, options = {}) {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || "veyora/products",
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error) {
          const uploadError = new Error(
            error.message || "Failed to upload image to Cloudinary"
          );
          uploadError.statusCode = error.http_code || 502;
          reject(uploadError);
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function deleteCloudinaryImage(publicId) {
  if (!publicId || !syncCloudinaryConfig()) return null;
  return cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}

export default cloudinary;
