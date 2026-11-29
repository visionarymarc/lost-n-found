import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import {
  closeMarketplaceListing,
  getMarketplaceListing,
  getSellerProfile,
  marketplaceError,
  startMarketplaceChat,
  type MarketplaceListing,
} from '../../services/marketplace'
import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Avatar from '../../components/Avatar'
import PostAttachment from '../../components/PostAttachment'
import { displayAttachments } from '../../services/postMediaTypes'
import TransactionReportForm from './TransactionReportForm'
import Modal from '../../components/Modal'

export default function MarketplaceDetail() {
  const { user } = useAuth()
  const { organizationId = '', listingId = '' } = useParams()
  return user ? (
    <Detail
      key={`${user.uid}/${organizationId}/${listingId}`}
      uid={user.uid}
      orgId={organizationId}
      listingId={listingId}
    />
  ) : null
}
function Detail({
  uid,
  orgId,
  listingId,
}: {
  uid: string
  orgId: string
  listingId: string
}) {
  const navigate = useNavigate()
  const [listing, setListing] = useState<MarketplaceListing | null>(null)
  const [profile, setProfile] =
    useState<Awaited<ReturnType<typeof getSellerProfile>>>(null)
  const [showProfile, setShowProfile] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [closeStatus, setCloseStatus] = useState<
    'completed' | 'withdrawn' | null
  >(null)
  useEffect(() => {
    let active = true
    getMarketplaceListing(orgId, listingId)
      .then(async (item) => {
        if (!active) return
        setListing(item)
        setLoading(false)
        if (item) {
          try {
            const value = await getSellerProfile(item.author_id)
            if (active) setProfile(value)
          } catch {
            if (active) setProfileError('Public profile could not be loaded.')
          }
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
  }, [orgId, listingId, version])
  async function message() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await startMarketplaceChat({
        organizationId: orgId,
        listingId,
      })
      navigate(`/messages/${result.conversationId}`)
    } catch (error) {
      setError(marketplaceError(error))
      setBusy(false)
    }
  }
  return (
    <AppShell>
      <Link className="button-secondary mb-6" to="/marketplace">
        Back to Marketplace
      </Link>
      {error && (
        <p role="alert" className="notice-error mb-5">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status">Loading listing…</p>
      ) : !listing ? (
        <FeedbackState
          title="Listing unavailable"
          description="The listing may not exist or you may not have access to its community."
        >
          <button
            className="button-primary"
            onClick={() => {
              setLoading(true)
              setError('')
              setVersion((v) => v + 1)
            }}
          >
            Try again
          </button>
        </FeedbackState>
      ) : (
        <article className="surface mx-auto max-w-2xl p-6 sm:p-8">
          <p className="eyebrow mb-3">
            {listing.listing_type === 'donation'
              ? 'Donation · Free'
              : 'For sale · Price agreed in chat'}{' '}
            · {listing.status}
          </p>
          <h1 className="text-3xl text-primary wrap-break-word">
            {listing.title}
          </h1>
          {displayAttachments(listing).length > 0 && <div className="relative aspect-4/3 mt-4 bg-secondary">
            <PostAttachment source={listing} title={listing.title} detail />
          </div>}
          <p className="mt-5 whitespace-pre-wrap wrap-break-word text-muted-foreground leading-7">
            {listing.description}
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <dt>Condition</dt>
            <dd>{listing.condition.replaceAll('-', ' ')}</dd>
            <dt>Category</dt>
            <dd>{listing.item_category}</dd>
            <dt>Listed</dt>
            <dd>
              {listing.created_at?.toDate().toLocaleDateString() || 'Just now'}
            </dd>
          </dl>
          <button
            className="mt-6 flex items-center gap-3 text-left"
            onClick={() => setShowProfile(true)}
          >
            <Avatar
              name={profile?.displayName || 'Community member'}
              photo={profile?.photoURL || ''}
            />
            <span>
              <strong className="block">
                {profile?.displayName || 'Community member'}
                {listing.author_id === uid ? ' (you)' : ''}
              </strong>
              <span className="text-sm text-primary underline">
                View public profile
              </span>
            </span>
          </button>
          <p className="mt-5 text-sm leading-6 text-muted-foreground">
            Arrange price, payment, and a collection location directly in chat.
            Marketplace does not process transactions.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {listing.status !== 'available' ? (
              <p role="status">
                This listing is {listing.status}. New chats are closed.
              </p>
            ) : listing.author_id === uid ? (
              <>
                <button
                  className="button-primary"
                  onClick={() => setCloseStatus('completed')}
                >
                  Mark completed
                </button>
                <button
                  className="button-secondary"
                  onClick={() => setCloseStatus('withdrawn')}
                >
                  Withdraw listing
                </button>
              </>
            ) : (
              <button
                className="button-primary"
                disabled={busy}
                onClick={() => void message()}
              >
                {busy ? 'Opening chat…' : 'Chat with author'}
              </button>
            )}
            <Link
              className="button-secondary"
              to={`/items/${orgId}/${listing.source_post_id}`}
            >
              Original found post
            </Link>
          </div>
        </article>
      )}
      {showProfile && (
        <Modal title="Public profile" onClose={() => setShowProfile(false)}>
          <Avatar
            name={profile?.displayName || 'Community member'}
            photo={profile?.photoURL || ''}
            className="size-20"
          />
          <h2 className="mt-4 text-2xl">
            {profile?.displayName || 'Community member'}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            {profileError ||
              (!profile
                ? 'This member has not shared a public profile yet.'
                : 'This is the name and photo shared by this member.')}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            A public profile is not identity verification. Private account
            details are not shared.
          </p>
        </Modal>
      )}
      {closeStatus === 'completed' && listing && <TransactionReportForm listing={listing}
        onClose={() => setCloseStatus(null)}
        onSaved={() => {
          setListing({ ...listing, status: 'completed' })
          setCloseStatus(null)
          setError('')
        }} />}
      {closeStatus === 'withdrawn' && (
        <Modal title="Withdraw this listing?"
          onClose={() => {
            if (!busy) setCloseStatus(null)
          }}
        >
          <p className="text-sm text-muted-foreground">
            It will no longer appear in available listings. Existing chats
            remain accessible. This cannot be reopened in v1.
          </p>
          <div className="mt-6 flex gap-3">
            <button
              disabled={busy}
              className="button-primary"
              onClick={async () => {
                if (busy) return
                setBusy(true)
                setError('')
                try {
                  await closeMarketplaceListing({
                    organizationId: orgId,
                    listingId,
                    status: closeStatus,
                  })
                  setListing(
                    (value) => value && { ...value, status: closeStatus },
                  )
                  setCloseStatus(null)
                } catch (error) {
                  setError(marketplaceError(error))
                  setCloseStatus(null)
                } finally {
                  setBusy(false)
                }
              }}
            >
              {busy ? 'Saving…' : 'Confirm'}
            </button>
            <button
              className="button-secondary"
              disabled={busy}
              onClick={() => setCloseStatus(null)}
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </AppShell>
  )
}
