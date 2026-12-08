import { Link } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import FeedbackState from '../../components/FeedbackState'
import OrganizationAvatar from '../../components/OrganizationAvatar'
import Icon from '../../components/Icon'
import type useProfileActivity from './useProfileActivity'
import type { ProfileView } from './useProfileActivity'

const titles = { all: 'Your posts', active: 'Active posts', resolved: 'Resolved posts', communities: 'Your communities' }

export default function ProfileActivity({ activity, view }: {
  activity: ReturnType<typeof useProfileActivity>
  view: ProfileView
}) {
  const { posts, organizations, loading, error } = activity
  return <section id="profile-activity" className="profile-activity" aria-label="Profile activity" aria-busy={loading}>
    <div className="profile-activity-heading">
      <h2>{titles[view]}</h2>
      <button type="button" className="button-secondary" onClick={activity.retry} disabled={loading || activity.loadingMore}>
        <Icon name="refresh" className="size-4" />Refresh
      </button>
    </div>
    {loading ? <p role="status" className="surface p-8 text-muted-foreground">Loading your activity…</p>
      : error && !posts.length ? <FeedbackState error title="Unable to load activity" description={error}>
        <button type="button" className="button-primary" onClick={activity.retry}>Try again</button>
      </FeedbackState>
      : view === 'communities' ? organizations.length ? <div className="profile-community-grid">
        {organizations.map(org => <Link key={org.id} to={`/info?organization=${encodeURIComponent(org.id)}`} className="surface profile-community-link">
          <OrganizationAvatar name={org.name} photo={org.logoURL} />
          <span><strong>{org.name}</strong><span>View community</span></span>
          <Icon name="chevron" className="size-4 ml-auto" />
        </Link>)}
      </div> : <FeedbackState title="No communities yet" description="Join an organization to see its posts." icon="building">
        <Link to="/info" className="button-primary">Find a community</Link>
      </FeedbackState>
      : posts.length ? <div className="post-grid">{posts.map(post => <PostCard key={`${post.organizationId}/${post.id}`} post={post} onUpdate={activity.updatePost} />)}</div>
      : <FeedbackState title={view === 'all' ? 'No posts yet' : view === 'active' ? 'No active posts' : 'No resolved posts'}
        description={view === 'resolved' ? 'Items you mark as resolved will appear here.' : 'Your lost and found item posts will appear here.'} icon="grid">
        <Link to="/report/new" className="button-primary">Post an item</Link>
      </FeedbackState>}
    {!loading && !error && <p className="profile-activity-count" role="status">{view === 'communities'
      ? `${organizations.length} ${organizations.length === 1 ? 'community' : 'communities'}`
      : `${posts.length} ${posts.length === 1 ? 'post' : 'posts'} shown${activity.hasMore ? ' · More available' : ''}`}</p>}
    {error && posts.length > 0 && <p role="alert" className="notice-error mt-4">{error}</p>}
    {!loading && activity.hasMore && <div className="mt-6 text-center"><button type="button" className="button-secondary"
      onClick={activity.loadMore} disabled={activity.loadingMore}>{activity.loadingMore ? 'Loading…' : 'Load more posts'}</button></div>}
  </section>
}
