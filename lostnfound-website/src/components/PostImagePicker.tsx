import { useEffect, useRef, useState } from 'react'
import { POST_IMAGE_ACCEPT, validatePostImage } from '../services/postMediaTypes'

function ImagePreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (image.current) image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={image} alt="Selected item preview" className="max-h-64 w-full rounded-lg object-contain" />
}

export default function PostImagePicker({ file, onChange }: {
  file: File | null
  onChange: (file: File | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="post-image" className="text-sm font-medium">Item image (optional)</label>
      <p id="post-image-help" className="text-sm text-muted-foreground">
        One JPG, PNG, or WebP image, up to 5 MB. Preview only for now;
        images cannot yet be attached to submitted posts.
      </p>
      <input
        ref={input}
        id="post-image"
        type="file"
        accept={POST_IMAGE_ACCEPT}
        aria-describedby={`post-image-help${error ? ' post-image-error' : ''}`}
        aria-invalid={!!error}
        className="w-full rounded-lg border border-border p-3 text-sm"
        onChange={(event) => {
          const selected = event.target.files?.[0]
          if (!selected) return
          try {
            validatePostImage(selected)
            setError('')
            onChange(selected)
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Choose a valid image.')
            onChange(null)
            event.target.value = ''
          }
        }}
      />
      {error && <p id="post-image-error" role="alert" className="text-sm text-red-700">{error}</p>}
      {file && <>
        <ImagePreview file={file} />
        <p className="break-all text-sm">{file.name}</p>
        <button type="button" className="button-secondary self-start" onClick={() => {
          onChange(null)
          setError('')
          if (input.current) input.current.value = ''
        }}>Remove image</button>
      </>}
    </div>
  )
}
