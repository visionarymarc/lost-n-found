import { profileLimits } from '../services/profiles'

/** Center-crop, resize, and strip metadata before saving a bounded image. */
async function prepareImage(file: File, width: number, height: number, limit: number, fit: 'cover' | 'contain' = 'cover'): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPG, PNG, or WebP image.')
  if (file.size > 5 * 1024 * 1024)
    throw new Error('Choose a photo smaller than 5 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    try { await image.decode() } catch { throw new Error('This image could not be opened. Try a different photo.') }
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error('This image could not be opened.')
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser could not prepare this photo.')
    const ratio = width / height
    const cropWidth = Math.min(image.naturalWidth, image.naturalHeight * ratio)
    const cropHeight = cropWidth / ratio
    if (fit === 'contain') {
      const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight)
      const drawnWidth = image.naturalWidth * scale
      const drawnHeight = image.naturalHeight * scale
      context.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight)
    } else {
      context.drawImage(image, (image.naturalWidth - cropWidth) / 2, (image.naturalHeight - cropHeight) / 2,
        cropWidth, cropHeight, 0, 0, width, height)
    }
    for (const quality of [0.85, 0.7, 0.55, 0.4]) {
      const result = canvas.toDataURL('image/webp', quality)
      if (result.length <= limit) return result
    }
    throw new Error('This photo is too detailed. Try a smaller image.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function prepareProfilePhoto(file: File): Promise<string> {
  return prepareImage(file, 320, 320, profileLimits.photoURL)
}

export function prepareProfileBanner(file: File): Promise<string> {
  return prepareImage(file, 1440, 400, profileLimits.bannerURL)
}

export function prepareOrganizationPhoto(file: File): Promise<string> {
  return prepareImage(file, 320, 320, profileLimits.photoURL, 'contain')
}
