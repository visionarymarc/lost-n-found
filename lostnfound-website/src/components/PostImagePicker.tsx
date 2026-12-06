import { useEffect, useRef, useState } from 'react'
import { POST_MEDIA_ACCEPT, POST_MEDIA_LIMIT, validatePostMedia, type SelectedAttachment } from '../services/postMediaTypes'

function ImagePreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement | HTMLVideoElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (image.current) image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  if (file.type.startsWith('video/')) return <video ref={image as React.RefObject<HTMLVideoElement>} controls preload="metadata" aria-label="Selected video preview" className="max-h-64 w-full rounded-lg" />
  return <img ref={image as React.RefObject<HTMLImageElement>} alt="Selected item preview" className="max-h-64 w-full rounded-lg object-contain" />
}

export default function PostImagePicker({ attachments, onChange }: {
  attachments: SelectedAttachment[]
  onChange: (attachments: SelectedAttachment[]) => void
}) {
  const [error, setError] = useState('')
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="post-image" className="text-sm font-medium">Image or video (optional)</label>
      <p id="post-image-help" className="text-sm text-muted-foreground">
        Choose up to {POST_MEDIA_LIMIT} attachments. JPG, PNG and WebP images can be up to 5 MB each.
        MP4 and WebM videos can be up to 25 MB each.
      </p>
      <input id="post-image" type="file" multiple accept={POST_MEDIA_ACCEPT}
        aria-describedby="post-image-help" className="w-full rounded-lg border border-border p-3 text-sm"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          const next = [...attachments]
          const errors: string[] = []
          for (const file of files) {
            try {
              validatePostMedia(file)
              if (next.length >= POST_MEDIA_LIMIT) throw new Error(`Choose at most ${POST_MEDIA_LIMIT} attachments.`)
              next.push({ file, id: crypto.randomUUID() })
            } catch (cause) {
              errors.push(`${file.name} — ${cause instanceof Error ? cause.message : 'Invalid file.'}`)
            }
          }
          onChange(next)
          setError(errors.join(' '))
        }}
      />
      {error && <p role="alert" className="notice-error">{error}</p>}
      <p role="status" className="text-sm">{attachments.length} of {POST_MEDIA_LIMIT} attachments selected</p>
      {attachments.map(({ id, file }) => <div key={id} className="rounded-lg border border-border p-3">
        <ImagePreview file={file} />
        <p className="break-all text-sm">{file.name}</p>
        <button type="button" className="button-secondary mt-2" aria-label={`Remove ${file.name}`}
          onClick={() => { onChange(attachments.filter((item) => item.id !== id)); setError('') }}>
          Remove attachment
        </button>
      </div>)}
    </div>
  )
}
