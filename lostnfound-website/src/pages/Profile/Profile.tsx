import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useProfile } from '../../context/profile'
import { usePostFeed } from '../../hooks/usePostFeed'
import StandaloneLayout from '../../components/StandaloneLayout'
import Avatar from '../../components/Avatar'
import Icon from '../../components/Icon'
import PostCard from '../../components/PostCard'
import ProfilePicturePicker from './ProfilePicturePicker'
import useProfileStats from './useProfileStats'
import './statistics.css'

export default function Profile() {
  const { profile } = useProfile()
  const { stats, error: statsError, retry: retryStats } = useProfileStats()
  const feed = usePostFeed(true, null, true)
  const [choosingPicture, setChoosingPicture] = useState(false)
  const [saved, setSaved] = useState(false)
  const posts = [...feed.posts].sort((a, b) => (b.creation_date?.toMillis() ?? 0) - (a.creation_date?.toMillis() ?? 0))
  const organizations = stats?.communities ?? (!feed.loading && !feed.error ? feed.organizations : undefined)
  return <StandaloneLayout className="statistics-page">
    <section className="profile-summary" aria-label="Your profile">
      <button type="button" className="statistics-avatar-button" aria-label="Change profile picture" onClick={() => { setChoosingPicture(true); setSaved(false) }}>
        <Avatar name={profile.displayName} photo={profile.photoURL || '/avatars/avatar-01.svg'} className="profile-picture" />
        <span className="statistics-avatar-edit"><Icon name="camera" className="size-4" /></span>
      </button>
      <div className="profile-summary-copy">
        <p className="eyebrow">My profile</p>
        <h1>{profile.displayName}</h1>
        <p>Your organizations and lost and found activity, all in one place.</p>
      </div>
    </section>
    {saved && <p role="status" className="notice-success mb-6">Your profile picture has been updated.</p>}
    <section className="profile-statistics" aria-label="Your statistics">
      <dl>
        <div><dt>Organizations</dt><dd><strong>{organizations?.length.toLocaleString() ?? '—'}</strong></dd></div>
        <div><dt>Total posts</dt><dd><strong>{stats?.total.toLocaleString() ?? '—'}</strong></dd></div>
        <div><dt>Active posts</dt><dd><strong>{stats ? (stats.total - stats.resolved).toLocaleString() : '—'}</strong></dd></div>
        <div><dt>Resolved posts</dt><dd><strong>{stats?.resolved.toLocaleString() ?? '—'}</strong></dd></div>
      </dl>
    </section>
    {statsError && <p role="alert" className="notice-error mb-6">Your post statistics could not be loaded. <button onClick={retryStats} className="underline">Retry statistics</button></p>}
    <section className="profile-organizations" aria-labelledby="your-organizations-title">
      <div className="profile-section-heading">
        <h2 id="your-organizations-title"><Icon name="building" className="size-5" />Your organizations</h2>
        <Link to="/info">Manage memberships<Icon name="arrow" className="size-4" /></Link>
      </div>
      {organizations ? organizations.length ? (
        <ul className="profile-organization-grid">
          {organizations.map((org) => {
            const counts = stats?.communities.find((community) => community.id === org.id)
            return <li key={org.id}>
              <Link to={`/info?organization=${encodeURIComponent(org.id)}`} className="profile-organization-card" aria-label={`View ${org.name}`}>
                <span className="profile-organization-icon"><Icon name="building" className="size-5" /></span>
                <div>
                  <h3>{org.name}</h3>
                  <p>{counts ? `${counts.total.toLocaleString()} ${counts.total === 1 ? 'post' : 'posts'} · ${counts.resolved.toLocaleString()} resolved` : 'Your organization'}</p>
                </div>
                <Icon name="arrow" className="size-4 shrink-0" />
              </Link>
            </li>
          })}
        </ul>
      ) : <div className="profile-empty"><Icon name="building" className="size-8" /><h3>No organizations yet</h3><p>Join an organization to connect with its members and share lost and found posts.</p><Link to="/info">Explore organizations</Link></div>
        : statsError && feed.error ? <p role="alert" className="notice-error">Your organizations could not be loaded. <button onClick={() => { retryStats(); feed.retry() }} className="underline">Retry organizations</button></p>
        : <p role="status" className="profile-empty">Loading your organizations…</p>}
    </section>
    <section className="profile-posts" aria-labelledby="your-posts-title">
      <div className="profile-section-heading">
        <h2 id="your-posts-title"><Icon name="grid" className="size-5" />Your posts</h2>
        {Boolean(organizations?.length) && <Link to="/report/new">Post an item<Icon name="plus" className="size-4" /></Link>}
      </div>
      <p className="profile-section-description">Your posts across all your organizations, newest first.</p>
      {feed.loading ? <p role="status" className="profile-empty">Loading your posts…</p> : feed.error && !posts.length ? <p role="alert" className="notice-error">{feed.error} <button onClick={feed.retry} className="underline">Retry posts</button></p> : posts.length ? <div className="post-grid">{posts.map((post) => <PostCard key={`${post.organizationId}/${post.id}`} post={post} onUpdate={(updated) => { feed.updatePost(updated); retryStats() }} />)}</div> : <div className="profile-empty"><Icon name="grid" className="size-8" /><h3>No posts yet</h3><p>Your lost and found posts will appear here.</p></div>}
      {feed.error && posts.length > 0 && <p role="alert" className="notice-error mt-5">{feed.error}</p>}
      {feed.hasMore && !feed.loading && <div className="mt-6 text-center"><button className="button-secondary" disabled={feed.loadingMore} onClick={feed.loadMore}>{feed.loadingMore ? 'Loading…' : 'Load more posts'}</button></div>}
    </section>
    {choosingPicture && <ProfilePicturePicker name={profile.displayName} picture={profile.photoURL} onClose={() => setChoosingPicture(false)} onSaved={() => { setChoosingPicture(false); setSaved(true) }} />}
  </StandaloneLayout>
}
