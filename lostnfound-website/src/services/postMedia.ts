import { getDownloadURL, getMetadata, ref, uploadBytesResumable, type FirebaseStorage } from 'firebase/storage'
import { validatePostMedia, type PostMedia } from './postMediaTypes'

export interface PostImageUpload {
  organizationId: string
  userId: string
  postId: string
  mediaId: string
  file: File
  onProgress?: (percent: number) => void
}

// A stable mediaId lets retries recover an upload whose completion response was lost.
export async function uploadPostMedia(storage: FirebaseStorage, input: PostImageUpload): Promise<PostMedia> {
  validatePostMedia(input.file)
  const segments = [input.organizationId, input.userId, input.postId, input.mediaId]
  if (segments.some((value) => !value || !/^[A-Za-z0-9_-]{1,128}$/.test(value))) {
    throw new Error('Invalid post image destination.')
  }
  const storagePath = `post-media/${segments.join('/')}`
  const destination = ref(storage, storagePath)
  try {
    const existing = await getMetadata(destination)
    if (existing.size !== input.file.size || existing.contentType !== input.file.type) {
      throw new Error('This upload ID is already used by another file.')
    }
    input.onProgress?.(100)
    return { kind: input.file.type.startsWith('video/') ? 'video' : 'image', storagePath,
      url: await getDownloadURL(destination), contentType: input.file.type, sizeBytes: existing.size }
  } catch (error) {
    if ((error as { code?: string }).code !== 'storage/object-not-found') throw error
  }
  const task = uploadBytesResumable(destination, input.file, {
    contentType: input.file.type,
  })
  await new Promise<void>((resolve, reject) => {
    task.on('state_changed', (snapshot) => {
      input.onProgress?.(Math.round(snapshot.bytesTransferred / snapshot.totalBytes * 100))
    }, reject, () => resolve())
  })
  return {
    kind: input.file.type.startsWith('video/') ? 'video' : 'image',
    storagePath,
    url: await getDownloadURL(destination),
    contentType: input.file.type,
    sizeBytes: task.snapshot.totalBytes,
  }
}
