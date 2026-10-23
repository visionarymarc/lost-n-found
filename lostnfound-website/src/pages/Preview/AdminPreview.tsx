import { useState } from 'react'
import Card from '../../components/Card'
import FormField from '../../components/FormField'
import {
  PreviewLayout,
  Stats,
  Badge,
  Notice,
  EmptyState,
  Modal,
  Select,
} from './components/PreviewUI'

const initialMembers = [
  {
    id: 1,
    name: 'Alex Morgan',
    email: 'alex@example.test',
    role: 'Admin',
    status: 'Active',
  },
  {
    id: 2,
    name: 'Maya Rivera',
    email: 'maya@example.test',
    role: 'Moderator',
    status: 'Active',
  },
  {
    id: 3,
    name: 'Jordan Lee',
    email: 'jordan@example.test',
    role: 'Member',
    status: 'Active',
  },
  {
    id: 4,
    name: 'Sam Chen',
    email: 'sam@example.test',
    role: 'Member',
    status: 'Pending',
  },
]
const initialQueue = [
  {
    id: 1,
    title: 'Found: silver laptop',
    reason: 'Possible duplicate report',
    author: 'Taylor Brooks',
  },
  {
    id: 2,
    title: 'Lost: blue gym bag',
    reason: 'Personal contact details in description',
    author: 'Casey Davis',
  },
]
export default function AdminPreview() {
  const [members, setMembers] = useState(initialMembers)
  const [queue, setQueue] = useState(initialQueue)
  const [notice, setNotice] = useState('')
  const [remove, setRemove] = useState<(typeof initialMembers)[number] | null>(
    null,
  )
  const [settings, setSettings] = useState({
    name: 'Westbridge University',
    access: 'Restricted',
    review: true,
  })
  const [draft, setDraft] = useState(settings)
  function moderate(id: number, approved: boolean) {
    setQueue(queue.filter((item) => item.id !== id))
    setNotice(
      approved
        ? 'Demo post approved and removed from the review queue.'
        : 'Demo post rejected and removed from the review queue.',
    )
  }
  return (
    <PreviewLayout
      title="Organization Admin"
      description="A considered workspace for a well-cared-for community."
      eyebrow="Future feature · Administration concept"
    >
      <div className="preview-notice">
        <strong>Demonstration only — no real authorization.</strong> Anyone with
        this preview link can explore this mock admin interface. Member roles,
        permissions, and moderation do not affect real accounts.
      </div>
      <Stats
        items={[
          {
            label: 'Active demo members',
            value: members.filter((member) => member.status === 'Active')
              .length,
            detail: 'Sample member records',
          },
          {
            label: 'Access requests',
            value: members.filter((member) => member.status === 'Pending')
              .length,
            detail: 'Waiting for review',
          },
          {
            label: 'Reported posts',
            value: queue.length,
            detail: 'In the moderation queue',
          },
        ]}
      />
      {notice && <Notice>{notice}</Notice>}
      <Card className="preview-panel">
        <div className="preview-section-title">
          <h2>Members & access requests</h2>
          <Badge>Demo admin</Badge>
        </div>
        <p className="preview-muted mb-3">
          On smaller screens, scroll the member table to see all actions.
        </p>
        <div
          className="preview-table-wrap"
          role="region"
          aria-label="Member table, scroll horizontally for actions"
          tabIndex={0}
        >
          <table className="preview-table">
            <caption className="sr-only">
              Mock organization member management
            </caption>
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td>
                    <strong>{member.name}</strong>
                    <small>{member.email}</small>
                  </td>
                  <td>{member.role}</td>
                  <td>
                    <Badge>{member.status}</Badge>
                  </td>
                  <td>
                    {member.id === 1 ? (
                      <span className="preview-muted">You · Demo account</span>
                    ) : member.status === 'Pending' ? (
                      <div className="preview-row">
                        <button
                          className="preview-button secondary"
                          onClick={() => {
                            setMembers(
                              members.map((item) =>
                                item.id === member.id
                                  ? { ...item, status: 'Active' }
                                  : item,
                              ),
                            )
                            setNotice(`${member.name} approved in this demo.`)
                          }}
                        >
                          Approve
                        </button>
                        <button
                          className="preview-text-button"
                          onClick={() => {
                            setMembers(
                              members.filter((item) => item.id !== member.id),
                            )
                            setNotice(
                              `${member.name}'s demo access request was rejected.`,
                            )
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <button
                        className="preview-text-button"
                        onClick={() => setRemove(member)}
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="preview-section-title">
        <h2>Community care</h2>
        <span>Review, then decide</span>
      </div>
      <div className="preview-split">
        <Card className="preview-panel">
          <h2>Reported-post queue</h2>
          {queue.length ? (
            queue.map((item) => (
              <article className="preview-moderation" key={item.id}>
                <div>
                  <h3>{item.title}</h3>
                  <p className="preview-muted mt-2">{item.reason}</p>
                  <p className="preview-muted">Posted by {item.author}</p>
                </div>
                <div className="preview-actions">
                  <button
                    className="preview-button secondary"
                    onClick={() => moderate(item.id, true)}
                  >
                    Approve
                  </button>
                  <button
                    className="preview-button danger"
                    onClick={() => moderate(item.id, false)}
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))
          ) : (
            <EmptyState
              title="All caught up"
              description="There are no more sample posts waiting for review."
            />
          )}
        </Card>
        <Card className="preview-panel">
          <h2>Organization settings</h2>
          <form
            className="preview-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (!draft.name.trim()) return
              setSettings(draft)
              setNotice('Organization settings saved in this demo only.')
            }}
          >
            <FormField
              id="org-name"
              label="Organization name"
              value={draft.name}
              onChange={(name) => setDraft({ ...draft, name })}
            />
            <Select
              label="Membership access"
              value={draft.access}
              onChange={(access) => setDraft({ ...draft, access })}
              options={['Restricted', 'Public']}
            />
            <label className="preview-check">
              <input
                type="checkbox"
                checked={draft.review}
                onChange={(event) =>
                  setDraft({ ...draft, review: event.target.checked })
                }
              />
              <span>
                Review reported posts
                <small>
                  Concept preference for the future moderation workflow.
                </small>
              </span>
            </label>
            <div className="preview-actions">
              <button className="preview-button">Save settings</button>
              <button
                type="button"
                className="preview-button secondary"
                onClick={() => {
                  setDraft(settings)
                  setNotice('Unsaved settings discarded.')
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </Card>
      </div>
      {remove && (
        <Modal title={`Remove ${remove.name}?`} onClose={() => setRemove(null)}>
          <p className="preview-prose">
            This will remove the member from the sample table for this visit. No
            real membership will change.
          </p>
          <div className="preview-actions">
            <button
              className="preview-button danger"
              onClick={() => {
                setMembers(members.filter((item) => item.id !== remove.id))
                setNotice(`${remove.name} removed from the demo member list.`)
                setRemove(null)
              }}
            >
              Remove demo member
            </button>
            <button
              className="preview-button secondary"
              onClick={() => setRemove(null)}
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </PreviewLayout>
  )
}
