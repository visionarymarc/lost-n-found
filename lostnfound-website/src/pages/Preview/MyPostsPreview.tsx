import { useState } from 'react'
import FormField from '../../components/FormField'
import { posts as samplePosts, type PreviewPost } from './data/mockData'
import {
  PreviewLayout,
  Stats,
  FilterTabs,
  PostCard,
  EmptyState,
  Modal,
  Notice,
  Select,
} from './components/PreviewUI'

export default function MyPostsPreview() {
  const [posts, setPosts] = useState(samplePosts.filter((post) => post.mine))
  const [filter, setFilter] = useState('All')
  const [status, setStatus] = useState('All statuses')
  const [empty, setEmpty] = useState(false)
  const [editing, setEditing] = useState<PreviewPost | null>(null)
  const [notice, setNotice] = useState('')
  const visible = empty
    ? []
    : posts.filter(
        (post) =>
          (filter === 'All' || post.type === filter) &&
          (status === 'All statuses' || post.status === status),
      )
  function changeStatus(id: string, status: PreviewPost['status']) {
    setPosts(posts.map((post) => (post.id === id ? { ...post, status } : post)))
    setNotice(`Post ${status.toLowerCase()} in this demo.`)
  }
  return (
    <PreviewLayout
      title="My Posts"
      description="Every report is a chance for a happy reunion. Keep yours up to date."
      action={
        <button
          className="preview-button secondary"
          onClick={() => setEmpty(!empty)}
        >
          {empty ? 'Restore sample posts' : 'Preview empty state'}
        </button>
      }
    >
      <Stats
        items={[
          {
            label: 'Your reports',
            value: empty ? 0 : posts.length,
            detail: 'Lost and found, together',
          },
          {
            label: 'Open reports',
            value: empty ? 0 : posts.filter((p) => p.status === 'Open').length,
            detail: 'Still looking for a connection',
          },
          {
            label: 'Happy reunions',
            value: empty
              ? 0
              : posts.filter((p) => p.status === 'Resolved').length,
            detail: 'A little care goes a long way',
          },
        ]}
      />
      <div className="preview-toolbar">
        <FilterTabs value={filter} onChange={setFilter} />
        <Select
          label="Status"
          value={status}
          onChange={setStatus}
          options={['All statuses', 'Open', 'Resolved', 'Archived']}
        />
      </div>
      {notice && <Notice>{notice}</Notice>}
      <div className="preview-section-title">
        <h2>Your reports</h2>
        <span role="status">{visible.length} posts</span>
      </div>
      {visible.length ? (
        <div className="preview-grid two">
          {visible.map((post) => (
            <PostCard key={post.id} post={post}>
              <button
                className="preview-button secondary"
                onClick={() => setEditing({ ...post })}
              >
                Edit
              </button>
              {post.status === 'Open' && (
                <button
                  className="preview-button"
                  onClick={() => changeStatus(post.id, 'Resolved')}
                >
                  Resolve
                </button>
              )}
              {post.status !== 'Archived' ? (
                <button
                  className="preview-text-button"
                  onClick={() => changeStatus(post.id, 'Archived')}
                >
                  Archive
                </button>
              ) : (
                <button
                  className="preview-text-button"
                  onClick={() => changeStatus(post.id, 'Open')}
                >
                  Reopen
                </button>
              )}
            </PostCard>
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            empty ? 'Your next reunion starts here' : 'No reports in this view'
          }
          description={
            empty
              ? 'Once you share a lost or found item, you will be able to follow its story here.'
              : 'Try another filter to see your sample reports.'
          }
          resetLabel={empty ? 'Restore sample posts' : 'Clear filters'}
          onReset={() => {
            setEmpty(false)
            setFilter('All')
            setStatus('All statuses')
          }}
        />
      )}
      {editing && (
        <Modal title="Edit your report" onClose={() => setEditing(null)}>
          <form
            className="preview-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (!editing.title.trim() || !editing.description.trim()) return
              setPosts(
                posts.map((post) =>
                  post.id === editing.id
                    ? {
                        ...editing,
                        title: editing.title.trim(),
                        description: editing.description.trim(),
                      }
                    : post,
                ),
              )
              setEditing(null)
              setNotice('Your report was updated in this demo.')
            }}
          >
            <FormField
              label="Item title"
              id="edit-title"
              value={editing.title}
              onChange={(title) => setEditing({ ...editing, title })}
            />
            <label className="preview-field">
              <span>Description</span>
              <textarea
                required
                rows={4}
                value={editing.description}
                onChange={(event) =>
                  setEditing({ ...editing, description: event.target.value })
                }
              />
            </label>
            <FormField
              label="Location"
              id="edit-location"
              value={editing.location}
              onChange={(location) => setEditing({ ...editing, location })}
            />
            <div className="preview-actions">
              <button className="preview-button">Save changes</button>
              <button
                type="button"
                className="preview-button secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PreviewLayout>
  )
}
