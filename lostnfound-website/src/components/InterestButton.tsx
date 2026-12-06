import { useEffect, useState } from 'react'
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import type { Post } from '../services/posts'
import Icon from './Icon'

export default function InterestButton({ post, uid }: { post: Post; uid: string }) {
  const [interested, setInterested] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const { organizationId, id, creation_date: created } = post
  const path = `organizations/${organizationId}/posts/${id}/interests/${uid}`
  useEffect(() => {
    // Read only this member's private subscription. Old post generations are ignored.
    return onSnapshot(doc(db, path), (snapshot) => {
      const generation = snapshot.data()?.source_created_at
      setInterested(!!generation && !!created && created.isEqual(generation))
    }, () => {
      setInterested(null)
      setError('Could not load your interest. Refresh to try again.')
    })
  }, [path, created])

  async function toggle() {
    if (busy || interested === null || !created) return
    setBusy(true)
    setFeedback('')
    setError('')
    try {
      const ref = doc(db, path)
      if (interested) await deleteDoc(ref)
      else await setDoc(ref, { created_at: serverTimestamp(), source_created_at: created })
      setFeedback(interested ? 'Interest removed.' : 'Interest saved.')
    } catch {
      setError('Could not update your interest. Check your connection and community access.')
    } finally {
      setBusy(false)
    }
  }
  return <section className="mt-4 space-y-2">
    <button type="button" className="button-secondary" aria-pressed={interested === true}
      disabled={busy || interested === null} onClick={() => void toggle()}>
      <Icon name="heart" />{interested ? 'Interested' : 'Express Interest'}
    </button>
    <p className="text-sm text-muted-foreground">{post.item_type === 'found'
      ? 'Get notified if this item becomes available in the marketplace.'
      : 'Save your interest in this lost item. To receive a marketplace alert, also express interest on the corresponding found post.'}</p>
    {feedback && <p role="status">{feedback}</p>}
    {error && <p role="alert" className="notice-error">{error}</p>}
  </section>
}
