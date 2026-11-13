export interface PostMedia {
  kind: 'image' | 'video'
  storagePath: string
  contentType: string
  sizeBytes: number
}

export const POST_IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const POST_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const POST_IMAGE_ACCEPT = POST_IMAGE_TYPES.join(',')

export function validatePostImage(file: Pick<File, 'type' | 'size'>): void {
  if (!POST_IMAGE_TYPES.some((type) => type === file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP image.')
  }
  if (file.size <= 0 || file.size > POST_IMAGE_MAX_BYTES) {
    throw new Error('Choose an image larger than 0 bytes and no larger than 5 MB.')
  }
}
