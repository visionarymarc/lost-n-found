import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Card from '../../components/Card'
import { posts, formatDate } from './data/mockData'
import {
  PreviewLayout,
  Badge,
  ItemArt,
  MessageDialog,
  Notice,
  Select,
  EmptyState,
} from './components/PreviewUI'

export default function PostDetailsPreview() {
  const [params, setParams] = useSearchParams()
  const post = posts.find(
    (post) => post.id === (params.get('id') || posts[0].id),
  )
  const [dialog, setDialog] = useState<'claim' | 'contact' | null>(null)
  const [notice, setNotice] = useState('')
  const [claimed, setClaimed] = useState<string[]>([])
  if (!post)
    return (
      <PreviewLayout
        title="Post not found"
        description="This sample report is not available."
      >
        <EmptyState description="Choose an item from Explore to see its details." />
        <Link className="preview-button" to="/preview/explore">
          Explore reports
        </Link>
      </PreviewLayout>
    )
  return (
    <PreviewLayout
      title="A little detail. A possible reunion."
      description="Take a closer look and help an item find its way home."
    >
      <div className="preview-toolbar">
        <Link to="/preview/explore" className="preview-text-button">
          ← Explore reports
        </Link>
        <Select
          label="Sample report"
          value={post.title}
          options={posts.map((post) => post.title)}
          onChange={(title) => {
            setParams({ id: posts.find((post) => post.title === title)!.id })
            setNotice('')
            setDialog(null)
          }}
        />
      </div>
      {notice && <Notice>{notice}</Notice>}
      <div className="preview-split">
        <div className="preview-stack">
          <div className="preview-details-art">
            <ItemArt
              icon={post.icon}
              label={post.title}
              warm={post.type === 'Lost'}
            />
          </div>
          <Card className="preview-panel">
            <div className="preview-row">
              <Badge>{post.type}</Badge>
              <Badge>{post.status}</Badge>
            </div>
            <h2 className="mt-4">{post.title}</h2>
            <p className="preview-prose">{post.description}</p>
            <dl className="preview-definition">
              <div>
                <dt>Category</dt>
                <dd>{post.category}</dd>
              </div>
              <div>
                <dt>{post.type === 'Lost' ? 'Date lost' : 'Date found'}</dt>
                <dd>{formatDate(post.date)}</dd>
              </div>
              <div>
                <dt>{post.type === 'Lost' ? 'Last seen' : 'Found at'}</dt>
                <dd>{post.location}</dd>
              </div>
              <div>
                <dt>Organization</dt>
                <dd>{post.organization}</dd>
              </div>
            </dl>
          </Card>
        </div>
        <div className="preview-stack">
          <Card className="preview-panel">
            <h2>
              {post.type === 'Found'
                ? 'Look familiar?'
                : 'Have you seen this item?'}
            </h2>
            <p className="preview-prose">
              {post.type === 'Found'
                ? 'Share a detail only the owner would know. A small clue can make a big difference.'
                : 'A helpful message could be the start of a happy reunion.'}
            </p>
            {post.status === 'Open' ? (
              <div className="preview-actions">
                {post.type === 'Found' && (
                  <button
                    className="preview-button"
                    disabled={claimed.includes(post.id)}
                    onClick={() => setDialog('claim')}
                  >
                    {claimed.includes(post.id)
                      ? 'Demo claim submitted'
                      : 'Claim Item'}
                  </button>
                )}
                <button
                  className="preview-button secondary"
                  onClick={() => setDialog('contact')}
                >
                  Contact Poster
                </button>
              </div>
            ) : (
              <p className="preview-notice mt-4">
                This report is {post.status.toLowerCase()}. New claims and
                messages are closed in this example.
              </p>
            )}
          </Card>
          <Card className="preview-panel">
            <p className="preview-eyebrow">Posted by</p>
            <div className="preview-person">
              <span className="preview-avatar">
                {post.author
                  .split(' ')
                  .map((word) => word[0])
                  .join('')}
              </span>
              <div>
                <strong>{post.author}</strong>
                <small>Community member</small>
              </div>
            </div>
            <p className="preview-muted mt-4">{post.organization}</p>
          </Card>
          <Card className="preview-panel">
            <h2>A thoughtful next step</h2>
            <p className="preview-muted">
              Keep identifying details private. A future claims flow would help
              members confirm ownership before arranging a handoff.
            </p>
          </Card>
        </div>
      </div>
      {dialog && (
        <MessageDialog
          title={
            dialog === 'claim'
              ? 'Tell us why this item is yours'
              : `Contact ${post.author}`
          }
          label={
            dialog === 'claim'
              ? 'Identifying details and message'
              : 'Your message'
          }
          submitLabel={
            dialog === 'claim' ? 'Submit demo claim' : 'Send demo message'
          }
          onClose={() => setDialog(null)}
          onSubmit={() => {
            if (dialog === 'claim') setClaimed([...claimed, post.id])
            setNotice(
              dialog === 'claim'
                ? 'Demo claim submitted. No real claim was created or sent.'
                : 'Demo message recorded. The poster has not been contacted.',
            )
            setDialog(null)
          }}
        />
      )}
    </PreviewLayout>
  )
}
