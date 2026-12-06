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
import { displayAttachments } from '../services/postMediaTypes'
import PostAttachment from './PostAttachment'
import InterestButton from './InterestButton'
import SavePostButton from './SavePostButton'
import { motion } from 'motion/react'
import {addDoc, collection, doc, getDoc, serverTimestamp} from "firebase/firestore";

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
  detail = false,
}: {
  post: Post
  detail?: boolean
  onUpdate: (post: Post) => void
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const hasMedia = displayAttachments(post).length > 0
  const mine = user?.uid === post.author_id
  const reduced = useReducedMotion()
    const [reportOpen, setReportOpen] = useState(false)
    const [reportReason, setReportReason] = useState('')
    const [reportDescription, setReportDescription] = useState('')
    const [reportBusy, setReportBusy] = useState(false)
    const [reportError, setReportError] = useState('')
    const [reportSuccess, setReportSuccess] = useState(false)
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
      const id = await createMessageService(db, user.uid).startConversation(post)

      navigate(`/messages/${id}`)
    } catch {
      setError(
        'The chat could not be opened. Check your connection and make sure this post is still active.',
      )
    } finally {
      setBusy(false)
    }
  }
  async function submitReport() {
        if (!user || mine || reportBusy || !reportReason) return

        setReportBusy(true)
        setReportError('')

        const userRef = doc(db, 'users', user.uid);
        const userSnapshot = await getDoc(userRef);
        if (!userSnapshot.exists()) {
            throw new Error('Unable to retrieve your user profile.');
        }
        const userData = userSnapshot.data();
        try {
            await addDoc(collection(db, 'organizations', post.organizationId, 'reports'), {
                post_id: post.id,
                offender_id: post.author_id,
                reporter_id: user.uid,
                reporter_first_name: userData.first_name ?? '',
                reporter_last_name: userData.last_name ?? '',
                reason: reportReason,
                description: reportDescription.trim(),
                status: 'Pending',
                reported_at: serverTimestamp()
            })

            setReportSuccess(true)

        } catch (error) {
            console.error('Error submitting report:', error)
            setReportError(
                'Your report could not be submitted. Please try again.'
            )
        } finally {
            setReportBusy(false)
        }
    }
  return (
    <motion.article className="post-card"
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -4 }}
      transition={{ duration: reduced ? 0 : 0.25 }}>
      <div
        className={hasMedia ? 'relative w-full aspect-4/3 max-h-96 overflow-hidden bg-secondary' : `post-visual ${post.item_type === 'lost' ? 'post-visual-lost' : 'post-visual-found'}`}
      >
        <span
          className={`status-badge pointer-events-none z-10 ${post.resolved ? 'badge-resolved' : post.item_type === 'lost' ? 'badge-lost' : 'badge-found'}`}
        >
          <span className="size-1.5 rounded-full bg-current" />
          {post.resolved
            ? 'Resolved'
            : post.item_type === 'lost'
              ? 'Lost item'
              : 'Found item'}
        </span>
        {hasMedia ? <PostAttachment key={post.id} source={post} title={post.post_title} detail={detail} /> : (
          <Icon
            name={categoryIcons[post.item_category] ?? 'grid'}
            className="post-item-icon"
          />
        )}
      </div>
      <div className="p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow min-w-0 truncate">
            {post.organizationName || 'Your community'}
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs capitalize text-muted-foreground">
            <Icon name={categoryIcons[post.item_category] ?? 'grid'} className="size-3.5" />
            {post.item_category}
          </span>
        </div>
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
        {detail && user && !mine && !post.resolved && !post.marketplace_listing_id &&
          post.item_category !== 'identification' && post.creation_date &&
          <InterestButton key={user.uid + post.id} post={post} uid={user.uid} />}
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
          {post.item_location && post.item_location.trim().length > 0 && (
            <span className="flex items-center gap-1.5">
              <Icon name="pin" className="size-3.5" />
              {post.item_location}
            </span>
          )}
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
              disabled={busy || post.resolved}
              className="button-secondary w-full"
            >
              <Icon
                name={post.resolved ? 'shield' : 'check'}
                className="size-4"
              />
              {post.resolved ? 'A happy reunion' : 'Mark resolved'}
            </button>
          ) : (
            <button
              onClick={message}
              disabled={busy || post.resolved}
              className="button-secondary w-full"
            >
              <Icon
                name={post.resolved ? 'shield' : 'chat'}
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
          {!mine && (
              <div className="mt-3 flex justify-end">
                  <button
                      type="button"
                      className="text-xs font-medium text-muted-foreground hover:text-red-700 transition-colors"
                      onClick={() => {
                          setReportReason('')
                          setReportDescription('')
                          setReportError('')
                          setReportSuccess(false)
                          setReportOpen(true)
                      }}
                  >
                      <Icon name="flag" className="mr-1 inline size-3.5" />
                      Report post
                  </button>
              </div>
          )}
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
              : 'Mark this post as resolved once the item has been returned or you no longer need help.'}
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
        {reportOpen && (
            <Modal
                title="Report this post"
                onClose={() => {
                    if (!reportBusy) setReportOpen(false)
                }}
            >
                {reportSuccess ? (
                    <div className="text-center">
                        <p className="font-semibold text-green-700">
                            Report submitted successfully.
                        </p>

                        <p className="mt-2 text-sm text-muted-foreground">
                            Thank you for helping keep your community safe.
                        </p>

                        <button
                            type="button"
                            className="button-primary mt-6 w-full"
                            onClick={() => setReportOpen(false)}
                        >
                            Close
                        </button>
                    </div>
                ) : (
                    <>
                        <p className="text-sm leading-6 text-muted-foreground">
                            Please select a reason for reporting this post.
                            You can also provide additional details below.
                        </p>

                        <div className="mt-5">
                            <label
                                htmlFor="report-reason"
                                className="mb-2 block text-sm font-semibold"
                            >
                                Report reason
                            </label>

                            <select
                                id="report-reason"
                                value={reportReason}
                                onChange={(e) => setReportReason(e.target.value)}
                                className="w-full rounded-lg border border-border bg-white p-3 text-sm"
                                disabled={reportBusy}
                            >
                                <option value="">Select a reason</option>
                                <option value="Inappropriate content">
                                    Inappropriate content
                                </option>
                                <option value="Spam or misleading information">
                                    Spam or misleading information
                                </option>
                                <option value="Harassment or suspicious behavior">
                                    Harassment or suspicious behavior
                                </option>
                                <option value="Fraudulent or false listing">
                                    Fraudulent or false listing
                                </option>
                                <option value="Other">
                                    Other
                                </option>
                            </select>
                        </div>

                        <div className="mt-5">
                            <label
                                htmlFor="report-description"
                                className="mb-2 block text-sm font-semibold"
                            >
                                Additional details
                                <span className="font-normal text-muted-foreground">
                            {' '}(optional)
                        </span>
                            </label>

                            <textarea
                                id="report-description"
                                value={reportDescription}
                                onChange={(e) => setReportDescription(e.target.value)}
                                placeholder="Explain why you are reporting this post..."
                                rows={4}
                                maxLength={1000}
                                disabled={reportBusy}
                                className="w-full resize-y rounded-lg border border-border bg-white p-3 text-sm"
                            />

                            <p className="mt-1 text-right text-xs text-muted-foreground">
                                {reportDescription.length}/1000
                            </p>
                        </div>

                        {reportError && (
                            <p role="alert" className="mt-4 text-sm text-red-700">
                                {reportError}
                            </p>
                        )}

                        <div className="mt-7 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={reportBusy}
                                onClick={() => setReportOpen(false)}
                                className="button-secondary"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={reportBusy || !reportReason}
                                onClick={submitReport}
                                className="button-primary"
                            >
                                {reportBusy ? 'Submitting...' : 'Submit Report'}
                            </button>
                        </div>
                    </>
                )}
            </Modal>
        )}
    </motion.article>
  )
}
