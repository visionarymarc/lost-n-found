export interface PostMedia {
  kind: 'image' | 'video'
  storagePath: string
  url: string
  contentType: string
  sizeBytes: number
}

export const POST_MEDIA_LIMIT = 5
export interface SelectedAttachment { id: string; file: File }

export const POST_IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const POST_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const POST_IMAGE_ACCEPT = POST_IMAGE_TYPES.join(',')
export const POST_VIDEO_MAX_BYTES = 25 * 1024 * 1024
export const POST_VIDEO_TYPES = ['video/mp4', 'video/webm'] as const
export const POST_MEDIA_ACCEPT = [...POST_IMAGE_TYPES, ...POST_VIDEO_TYPES].join(',')

export function validatePostMedia(file: Pick<File, 'type' | 'size'>): void {
  if (POST_VIDEO_TYPES.some((type) => type === file.type)) {
    if (file.size <= 0 || file.size > POST_VIDEO_MAX_BYTES) {
      throw new Error('Choose a video larger than 0 bytes and no larger than 25 MB.')
    }
    return
  }
  validatePostImage(file)
}

export function validatePostImage(file: Pick<File, 'type' | 'size'>): void {
  if (!POST_IMAGE_TYPES.some((type) => type === file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP image.')
  }
  if (file.size <= 0 || file.size > POST_IMAGE_MAX_BYTES) {
    throw new Error('Choose an image larger than 0 bytes and no larger than 5 MB.')
  }
}

// Older posts sometimes only carry the image URL mirror.
export interface MediaSource {
  item_media?: PostMedia | PostMedia[]
  item_images?: string | string[]
}

export function displayAttachments(source: MediaSource): Pick<PostMedia, 'kind' | 'url'>[] {
  const ordered = new Map<string, Pick<PostMedia, 'kind' | 'url'>>()
  const attachments = Array.isArray(source.item_media) ? source.item_media : [source.item_media]
  for (const item of attachments) {
    if (item?.url && (item.kind === 'video' || item.kind === 'image')) ordered.set(item.url, item)
  }
  const images = Array.isArray(source.item_images) ? source.item_images : [source.item_images]
  for (const url of images) {
    if (typeof url === 'string' && url && !ordered.has(url)) ordered.set(url, { kind: 'image', url })
  }
  return [...ordered.values()]
}
