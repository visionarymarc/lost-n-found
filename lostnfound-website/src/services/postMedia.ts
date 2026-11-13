import { ref, uploadBytesResumable, type FirebaseStorage } from 'firebase/storage'
import { validatePostImage, type PostMedia } from './postMediaTypes'

export interface PostImageUpload {
  organizationId: string
  userId: string
  postId: string
  mediaId: string
  file: File
  onProgress?: (percent: number) => void
}

// No Firestore calls or public download URLs: the later createPost function
// must verify this object before attaching it to a post.
export async function uploadPostImage(storage: FirebaseStorage, input: PostImageUpload): Promise<PostMedia> {
  validatePostImage(input.file)
  const segments = [input.organizationId, input.userId, input.postId, input.mediaId]
  if (segments.some((value) => !value || !/^[A-Za-z0-9_-]{1,128}$/.test(value))) {
    throw new Error('Invalid post image destination.')
  }
  const storagePath = `post-media/${segments.join('/')}`
  const task = uploadBytesResumable(ref(storage, storagePath), input.file, {
    contentType: input.file.type,
  })
  await new Promise<void>((resolve, reject) => {
    task.on('state_changed', (snapshot) => {
      input.onProgress?.(Math.round(snapshot.bytesTransferred / snapshot.totalBytes * 100))
    }, reject, () => resolve())
  })
  return {
    kind: 'image',
    storagePath,
    contentType: input.file.type,
    sizeBytes: task.snapshot.totalBytes,
  }
}
