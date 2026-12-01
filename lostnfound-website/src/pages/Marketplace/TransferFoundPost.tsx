import TermsAgreement from '../../components/TermsAgreement'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { db } from '../../firebase/config'
import { createPostService, type Post } from '../../services/posts'
import {
  conditions,
  marketplaceError,
  transferFoundPost,
} from '../../services/marketplace'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'

export default function TransferFoundPost() {
  const { user } = useAuth()
  const { organizationId = '', postId = '' } = useParams()
  return user ? (
    <TransferForm
      key={`${user.uid}/${organizationId}/${postId}`}
      uid={user.uid}
      orgId={organizationId}
      postId={postId}
    />
  ) : null
}
function TransferForm({
  uid,
  orgId,
  postId,
}: {
  uid: string
  orgId: string
  postId: string
}) {
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [condition, setCondition] = useState('good')
  const [kind, setKind] = useState('donation')
  const [confirmed, setConfirmed] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsError, setTermsError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let active = true
    createPostService(db, uid)
      .getPost(orgId, postId)
      .then((value) => {
        if (active) {
          setPost(value)
          setTitle(value?.post_title || '')
          setDescription(value?.post_body || '')
          setLoading(false)
        }
      })
      .catch((error) => {
        if (active) {
          setError(marketplaceError(error))
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [uid, orgId, postId, version])
  const allowed =
    post &&
    post.author_id === uid &&
    post.item_type === 'found' &&
    post.item_category !== 'identification' &&
    !post.resolved &&
    !post.marketplace_listing_id &&
    post.marketplace_expires_at &&
    post.marketplace_expires_at.toMillis() <= now
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">Your choice, after 90 days</p>
          <h1>Move to Marketplace</h1>
          <p>Give your unclaimed found item a second chapter.</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="notice-error mb-5">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status">Checking your found post…</p>
      ) : post?.marketplace_listing_id ? (
        <FeedbackState
          title="Already in Marketplace"
          description="This found post has already been transferred."
        >
          <Link
            className="button-primary"
            to={`/marketplace/${orgId}/${post.marketplace_listing_id}`}
          >
            View listing
          </Link>
        </FeedbackState>
      ) : !allowed ? (
        <FeedbackState
          title="This post is not eligible yet"
          description={
            post?.marketplace_expires_at && !post.resolved
              ? `Only the author can transfer an unresolved found post after ${post.marketplace_expires_at.toDate().toLocaleString()}. Identification documents are excluded.`
              : 'Only your unresolved found posts can be transferred after the server assigns a 90-day holding period. Identification documents are excluded.'
          }
        >
          <button
            className="button-secondary"
            onClick={() => {
              setError('')
              setLoading(true)
              setNow(Date.now())
              setVersion((v) => v + 1)
            }}
          >
            Check again
          </button>
          <Link to="/loggedin?author=me" className="button-primary">
            Your posts
          </Link>
        </FeedbackState>
      ) : (
        <form
          className="surface mx-auto max-w-2xl space-y-5 p-6"
          onSubmit={async (event) => {
            event.preventDefault()
            if (busy) return
            if (!termsAccepted) {
              setTermsError('Please agree to the Marketplace Terms of Service before transferring.')
              return
            }
            if (!confirmed) return
            setBusy(true)
            setError('')
            try {
              const result = await transferFoundPost({
                organizationId: orgId,
                postId,
                title,
                description,
                condition,
                listing_type: kind,
              })
              navigate(`/marketplace/${orgId}/${result.listingId}`, {
                replace: true,
              })
            } catch (error) {
              setError(marketplaceError(error))
              setBusy(false)
            }
          }}
        >
          <label className="block text-sm font-semibold">
            Title
            <input
              className="mt-2 w-full rounded-xl border border-border bg-card p-3 text-foreground"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold">
            Description and known defects
            <textarea
              className="mt-2 w-full rounded-xl border border-border bg-card p-3 text-foreground"
              required
              rows={5}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold">
            Item condition
            <select
              className="filter-select mt-2 block"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              {conditions.map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll('-', ' ')}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Listing type
            <select
              className="filter-select mt-2 block"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="donation">Donate · Free</option>
              <option value="sale">Sell · Price agreed in chat</option>
            </select>
          </label>
          <p className="text-sm leading-6 text-muted-foreground">
            Category: {post.item_category}. Your original found post stays in
            your history as resolved. Price, collection arrangements, and
            payment are agreed directly between users in chat.
          </p>
          <label className="flex items-start gap-3 text-sm">
            <input
              className="mt-1"
              type="checkbox"
              required
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            I confirm this item is still unclaimed and I want to move it to
            Marketplace.
          </label>
          <TermsAgreement
            variant="marketplace"
            checked={termsAccepted}
            onChange={(checked) => {
              setTermsAccepted(checked)
              setTermsError('')
            }}
            disabled={busy}
            error={termsError}
          />
          <div className="flex gap-3">
            <button className="button-primary" disabled={busy || !confirmed || !termsAccepted}>
              {busy ? 'Moving…' : 'Create marketplace listing'}
            </button>
            <Link className="button-secondary" to="/marketplace">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </AppShell>
  )
}
