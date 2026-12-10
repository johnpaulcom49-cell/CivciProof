import { cloudinary } from '../config/cloudinary.js'
import { isCloudinaryConfigured } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'

export function assertUploadConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'File storage is not configured on this server (set CLOUDINARY_* env vars)',
      'STORAGE_NOT_CONFIGURED',
    )
  }
}

export function uploadBufferToCloudinary(buffer, { folder, resourceType = 'auto' }) {
  assertUploadConfigured()
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) reject(new ApiError(502, `Upload failed: ${error.message}`, 'UPLOAD_FAILED'))
        else resolve(result)
      },
    )
    stream.end(buffer)
  })
}

export async function destroyCloudinaryAsset(publicId, resourceType = 'image') {
  assertUploadConfigured()
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
  } catch {
    // Best effort: a stale remote asset must not block DB bookkeeping.
  }
}
