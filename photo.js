const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_UPLOAD_BYTES = 5242880 // 5 MB server limit
const MAX_RAW_BYTES = 25 * 1024 * 1024 // avoid crashing mobile RAM on giant raw files

function canvasToBlob(canvas, type, quality) {
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), type, quality)
  })
}

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close?.()
      }
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  try {
    await img.decode()
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(url)
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

/**
 * Compresses/resizes an image client-side before uploading to slash bandwidth, disk, and server RAM.
 * Throws a plain { code, message } error if the file is invalid or cannot be processed.
 */
export async function compressPhoto(file, { maxDimension = 1080, quality = 0.76, skipUnderBytes = 140 * 1024 } = {}) {
  if (!file || !ALLOWED_TYPES.includes(file.type)) {
    throw { code: 'INVALID_PHOTO_TYPE', message: 'اختار صورة JPG أو PNG أو WebP' }
  }

  if (file.size > MAX_RAW_BYTES) {
    throw { code: 'PHOTO_TOO_LARGE', message: 'حجم الصورة كبير جدًا، اختار صورة أصغر' }
  }

  const decoded = await decodeImage(file).catch(() => {
    throw { code: 'INVALID_PHOTO_TYPE', message: 'الصورة دي مش بتفتح. اختار صورة تانية.' }
  })

  try {
    const longest = Math.max(decoded.width, decoded.height)
    // Leave already small photos untouched to preserve quality/transparency.
    if (file.size <= skipUnderBytes && longest <= maxDimension) {
      return file
    }

    const scale = Math.min(1, maxDimension / Math.max(1, longest))
    let targetW = Math.max(1, Math.round(decoded.width * scale))
    let targetH = Math.max(1, Math.round(decoded.height * scale))

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      if (file.size <= MAX_UPLOAD_BYTES) return file
      throw { code: 'PHOTO_TOO_LARGE', message: 'اختار صورة أصغر من ٥ ميجا' }
    }

    const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '')
    const attempts = [
      { scale: 1, q: quality },
      { scale: 1, q: Math.max(0.55, quality - 0.14) },
      { scale: 0.75, q: 0.62 }
    ]

    let bestBlob = null
    for (const attempt of attempts) {
      const w = Math.max(1, Math.round(targetW * attempt.scale))
      const h = Math.max(1, Math.round(targetH * attempt.scale))
      canvas.width = w
      canvas.height = h
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(decoded.source, 0, 0, w, h)

      const blob = await canvasToBlob(canvas, 'image/jpeg', attempt.q)
      if (!blob) continue
      if (!bestBlob || blob.size < bestBlob.size) bestBlob = blob
      if (blob.size <= MAX_UPLOAD_BYTES && (blob.size < file.size || file.size > MAX_UPLOAD_BYTES)) {
        return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg', lastModified: Date.now() })
      }
    }

    if (bestBlob && bestBlob.size <= MAX_UPLOAD_BYTES && bestBlob.size < file.size) {
      return new File([bestBlob], `${baseName}.jpg`, { type: 'image/jpeg', lastModified: Date.now() })
    }

    if (file.size <= MAX_UPLOAD_BYTES) return file
    throw { code: 'PHOTO_TOO_LARGE', message: 'اختار صورة أصغر من ٥ ميجا' }
  } finally {
    decoded.cleanup()
  }
}

export function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
