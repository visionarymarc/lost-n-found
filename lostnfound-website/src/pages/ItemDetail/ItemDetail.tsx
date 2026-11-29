import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { db } from '../../firebase/config'
import { useAuth } from '../../context/auth'
import { createPostService, type Post } from '../../services/posts'
import AppShell from '../../components/AppShell'
import PostCard from '../../components/PostCard'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'

export default function ItemDetail() {
  const { user } = useAuth()
  const { organizationId = '', postId = '' } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [copied, setCopied] = useState('')
  useEffect(() => {
    if (!user) return
    let active = true
    createPostService(db, user.uid)
      .getPost(organizationId, postId)
      .then((value) => {
        if (active) {
          setPost(value)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setError(
            'This item could not be loaded. It may belong to a community you cannot access, or your connection may be unavailable.',
          )
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [user, organizationId, postId, version])
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <Link
            to="/loggedin"
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"
          >
            <Icon name="arrowLeft" className="size-4" />
            Back to discover
          </Link>
          <h1>A little closer to home.</h1>
        </div>
        <button
          className="button-secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href)
              setCopied(
                'Link copied. Only members of this community can open it.',
              )
            } catch {
              setCopied('Copy the link from your browser’s address bar.')
            }
          }}
        >
          <Icon name="globe" className="size-4" />
          Copy item link
        </button>
      </div>
      {copied && (
        <p role="status" className="notice-success mb-5">
          {copied}
        </p>
      )}
      <div className="mx-auto max-w-2xl">
        {loading ? (
          <p role="status" className="surface p-10 text-center">
            Loading item…
          </p>
        ) : error ? (
          <FeedbackState
            error
            title="This item isn't available"
            description={error}
          >
            <button
              onClick={() => {
                setError('')
                setLoading(true)
                setVersion((value) => value + 1)
              }}
              className="button-primary"
            >
              Try again
            </button>
          </FeedbackState>
        ) : post ? (
          <PostCard key={post.organizationId + post.id} detail post={post} onUpdate={setPost} />
        ) : (
          <FeedbackState
            title="We couldn't find that item"
            description="The post may no longer be available. Explore the latest items in your community."
          >
            <Link to="/loggedin" className="button-primary">
              Browse items
            </Link>
          </FeedbackState>
        )}
      </div>
    </AppShell>
  )
}
