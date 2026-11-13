import { useState } from 'react'
import type { Post } from '../services/posts'

export default function PostAttachment({ post }: { post: Post }) {
  const [failedUrl, setFailedUrl] = useState('')
  const media = post.item_media?.[0]
  const url = media?.url ?? post.item_images?.[0]
  if (!url) return null
  if (failedUrl === url) return <p role="status" className="p-4 text-sm text-muted-foreground">The attachment could not be loaded.</p>
  if (media?.kind === 'video') {
    return <video src={url} controls preload="metadata" playsInline aria-label={`Video of ${post.post_title}`} className="max-h-96 w-full bg-black" onError={() => setFailedUrl(url)} />
  }
  return <img src={url} alt={post.post_title} loading="lazy" className="max-h-96 w-full object-contain" onError={() => setFailedUrl(url)} />
}
