import { useState } from 'react'
import { useSavedPosts } from '../context/savedPosts'
import { savedPostId } from '../services/savedPosts'
import Icon from './Icon'

export default function SavePostButton({ organizationId, postId }: { organizationId: string; postId: string }) {
  const saved = useSavedPosts()
  const [error, setError] = useState('')
  const id = savedPostId(organizationId, postId)
  const active = saved.isSaved(organizationId, postId)
  const busy = saved.pending.has(id)

  async function toggle() {
    setError('')
    try {
      if (active) await saved.remove(id)
      else await saved.save(organizationId, postId)
    } catch {
      setError('Could not update this bookmark. Check your connection and community access, then try again.')
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        className={`button-secondary w-full ${active ? 'border-primary bg-secondary text-primary' : ''}`}
        aria-label={active ? 'Unsave post' : 'Save post'}
        aria-pressed={active}
        disabled={saved.loading || Boolean(saved.error) || busy}
        onClick={() => { void toggle() }}
      >
        <Icon name="bookmark" className={`size-4 ${active ? 'fill-current' : ''}`} />
        {busy ? 'Updating…' : saved.loading ? 'Loading saved status…' : active ? 'Saved' : 'Save post'}
      </button>
      {(error || saved.error) && <p role="alert" className="mt-2 text-sm text-red-700">{error || saved.error}</p>}
      {saved.error && <button type="button" className="mt-2 text-sm underline" onClick={saved.retry}>Retry saved posts</button>}
    </div>
  )
}
