import { useState } from 'react'
import Modal from './Modal'
import type { MediaSource } from '../services/postMediaTypes'
import { displayAttachments } from '../services/postMediaTypes'

export default function PostAttachment({ source, title, detail = false }: {
  source: MediaSource
  title: string
  detail?: boolean
}) {
  const media = displayAttachments(source)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [failedUrl, setFailedUrl] = useState('')
  const current = media[index] ?? media[0]
  if (!current) return null

  function move(offset: number) {
    setIndex((i) => (i + offset + media.length) % media.length)
  }
  function navigation() {
    return <div className="flex items-center justify-center gap-3">
      {media.length > 1 && <button type="button" className="button-secondary" onClick={() => move(-1)} aria-label="Previous attachment">←</button>}
      <span aria-live="polite">{index + 1} / {media.length} · {current.kind === 'video' ? 'Video' : 'Image'}</span>
      {media.length > 1 && <button type="button" className="button-secondary" onClick={() => move(1)} aria-label="Next attachment">→</button>}
    </div>
  }
  // Unmounting the player on navigation or close also stops playback.
  function renderAttachment(enlarged: boolean) {
    const className = enlarged ? 'w-full h-[60dvh] object-contain' : 'h-full w-full object-contain'
    if (failedUrl === current.url) return <span role="status">The attachment could not be loaded.</span>
    return current.kind === 'video'
      ? <video key={current.url} className={className} src={current.url} controls={enlarged}
          playsInline preload="metadata" aria-label={`Video of ${title}`} onError={() => setFailedUrl(current.url)} />
      : <img className={className} src={current.url} alt={title} loading="lazy" onError={() => setFailedUrl(current.url)} />
  }
  return <>
    <button type="button" className="absolute inset-0 h-full w-full" onClick={() => setOpen(true)}
      aria-label={`Enlarge ${current.kind} of ${title}`}>
      {renderAttachment(false)}
      <span className="absolute right-2 top-2 rounded-full bg-black/75 px-3 py-1 text-sm text-white">
        {current.kind === 'video' ? '▶ Video' : 'Enlarge'}{media.length > 1 && ` · ${media.length} attachments`}
      </span>
    </button>
    {detail && media.length > 1 && <div className="absolute inset-x-0 bottom-0 bg-card/95 p-1">{navigation()}</div>}
    {open && <Modal title={title} wide onClose={() => setOpen(false)} onArrow={move}>
      <div className="grid place-items-center">{renderAttachment(true)}</div>
      {navigation()}
    </Modal>}
  </>
}
