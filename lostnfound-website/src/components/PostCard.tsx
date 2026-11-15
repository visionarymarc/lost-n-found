import useReducedMotion from '../hooks/useReducedMotion'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { db } from '../firebase/config'
import { createPostService, type Post } from '../services/posts'
import { createMessageService } from '../services/messages'
import Icon, { type IconName } from './Icon'
import MemberIdentity from './MemberIdentity'
import Modal from './Modal'
import SavePostButton from './SavePostButton'
import { motion } from 'motion/react'

const categoryIcons: Record<string, IconName> = {
  electronics: 'headphones',
  keys: 'keys',
  bags: 'bag',
  clothing: 'shirt',
  identification: 'card',
  other: 'grid',
}
export default function PostCard({
  post,
  onUpdate,
}: {
  post: Post
  onUpdate: (post: Post) => void
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const mine = user?.uid === post.author_id
  const reduced = useReducedMotion()
  async function resolve() {
    if (!user || busy) return
    setBusy(true)
    setError('')
    try {
      await createPostService(db, user.uid).setResolved(
        post.organizationId,
        post.id,
        !post.resolved,
      )
      onUpdate({ ...post, resolved: !post.resolved })
      setConfirm(false)
    } catch {
      setError(
        'The status could not be saved. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  async function message() {
    if (!user || busy) return
    setBusy(true)
    setError('')
    try {
      const id = await createMessageService(db, user.uid).startConversation(
        post,
        {
          first_name: post.first_name,
          last_name: post.last_name,
          profile_picture: post.profile_picture,
        },
      )
      navigate(`/messages/${id}`)
    } catch {
      setError(
        'The chat could not be opened. Check your connection and make sure this post is still active.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <motion.article className="post-card"
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -4 }}
      transition={{ duration: reduced ? 0 : 0.25 }}>
      <div
        className={`post-visual ${post.item_type === 'lost' ? 'post-visual-lost' : 'post-visual-found'}`}
      >
        <span
          className={`status-badge ${post.resolved ? 'badge-resolved' : post.item_type === 'lost' ? 'badge-lost' : 'badge-found'}`}
        >
          <span className="size-1.5 rounded-full bg-current" />
          {post.resolved
            ? 'Resolved'
            : post.item_type === 'lost'
              ? 'Lost item'
              : 'Found item'}
        </span>
        <Icon
          name={categoryIcons[post.item_category] ?? 'grid'}
          className="post-item-icon"
        />
        <span className="post-category-label">{post.item_category}</span>
      </div>
      <div className="p-5 sm:p-6">
        <p className="eyebrow mb-2 truncate">
          {post.organizationName || 'Your community'}
        </p>
        <h3 className="wrap-break-word text-2xl leading-tight text-primary">
          <Link
            className="hover:underline"
            to={`/items/${encodeURIComponent(post.organizationId)}/${encodeURIComponent(post.id)}`}
          >
            {post.post_title}
          </Link>
        </h3>
        <p
          className={`mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-muted-foreground ${expanded ? '' : 'line-clamp-3'}`}
        >
          {post.post_body}
        </p>
        {post.post_body.length > 140 && (
          <button
            className="mt-2 text-xs font-semibold text-primary"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Icon name="pin" className="size-3.5" />
            {post.item_location}
          </span>
          {post.occurred_at && (
            <span className="flex items-center gap-1.5">
              <Icon name="clock" className="size-3.5" />
              {post.occurred_at
                .toDate()
                .toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
            </span>
          )}
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <MemberIdentity
            uid={post.author_id}
            firstName={post.first_name}
            lastName={post.last_name}
            profilePicture={post.profile_picture}
            subtitle={
              post.creation_date
                ? `Posted ${post.creation_date.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'  })}`
                : 'Just posted'
            }
          />
        </div>
        <div className="mt-5">
          {post.marketplace_listing_id ? (
            <Link className="button-secondary w-full" to={`/marketplace/${post.organizationId}/${post.marketplace_listing_id}`}>View marketplace listing</Link>
          ) : mine ? (
            <button
              onClick={() => {
                setError('')
                setConfirm(true)
              }}
              className="button-secondary w-full"
            >
              <Icon
                name={post.resolved ? 'refresh' : 'check'}
                className="size-4"
              />
              {post.resolved ? 'Reopen post' : 'Mark resolved'}
            </button>
          ) : (
            <button
              onClick={message}
              disabled={busy || post.resolved}
              className="button-secondary w-full"
            >
              <Icon
                name={post.resolved ? 'check' : 'chat'}
                className="size-4"
              />
              {post.resolved
                ? 'A happy reunion'
                : busy
                  ? 'Opening chat…'
                  : 'Message about this item'}
            </button>
          )}
        </div>
        <SavePostButton organizationId={post.organizationId} postId={post.id} />
        {mine && post.item_type === 'found' && post.item_category !== 'identification' && !post.resolved && !post.marketplace_listing_id && (
          <div className="mt-4 text-sm">
            <p className="text-muted-foreground">{post.marketplace_expires_at ? `Marketplace eligibility: ${post.marketplace_expires_at.toDate().toLocaleDateString()}` : 'Marketplace eligibility is assigned by the server, 90 days after posting.'}</p>
            <Link className="button-secondary mt-3 w-full" to={`/marketplace/new/${post.organizationId}/${post.id}`}>Marketplace options</Link>
          </div>
        )}
        {error && !confirm && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
      {confirm && (
        <Modal
          title={
            post.resolved
              ? 'Reopen this post?'
              : 'One step closer to a happy reunion.'
          }
          onClose={() => {
            if (!busy) setConfirm(false)
          }}
        >
          <p className="text-sm leading-7 text-muted-foreground">
            {post.resolved
              ? 'This item will be marked as active again, so community members can contact you.'
              : 'Mark this post as resolved once the item has been returned or you no longer need help. You can reopen it later.'}
          </p>
          {error && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-7 flex justify-end gap-3">
            <button
              disabled={busy}
              onClick={() => setConfirm(false)}
              className="button-secondary"
            >
              Cancel
            </button>
            <button
              onClick={resolve}
              disabled={busy}
              className="button-primary"
            >
              {busy
                ? 'Saving…'
                : post.resolved
                  ? 'Reopen post'
                  : 'Mark resolved'}
            </button>
          </div>
        </Modal>
      )}
    </motion.article>
  )
}
