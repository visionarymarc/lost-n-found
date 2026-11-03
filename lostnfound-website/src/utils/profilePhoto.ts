import { maxProfilePictureLength } from '../services/profilePictures'

/** Resize and strip metadata before storing a small avatar, not the original file. */
export async function prepareProfilePhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPG, PNG, or WebP image.')
  if (file.size > 5 * 1024 * 1024)
    throw new Error('Choose a photo smaller than 5 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error('This image could not be opened.')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 320
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser could not prepare this photo.')
    const side = Math.min(image.naturalWidth, image.naturalHeight)
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      320,
      320,
    )
    const result = canvas.toDataURL('image/webp', 0.8)
    if (result.length > maxProfilePictureLength)
      throw new Error('This photo is too detailed. Try a smaller image.')
    return result
  } finally {
    URL.revokeObjectURL(url)
  }
}
