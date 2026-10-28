import { Link } from 'react-router-dom'
import { useProfile } from '../../context/profile'
import { usePostFeed } from '../../hooks/usePostFeed'
import AppShell from '../../components/AppShell'
import Icon from '../../components/Icon'
import PostCollection from '../../components/PostCollection'
import Reveal from '../../components/Reveal'

export default function Home() {
  const { profile } = useProfile()
  const feed = usePostFeed()
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">Your community, connected</p>
          <h1>Welcome back, {profile.displayName.split(' ')[0]}.</h1>
          <p>Let's help good things find their way home.</p>
        </div>
      </div>
      <Reveal><section className="discovery-banner">
        <div className="relative z-10 max-w-md">
          <p className="eyebrow !text-[#d4b674]">
            A little community. A lot of possibility.
          </p>
          <h2 className="mt-4 text-3xl leading-tight text-white sm:text-4xl">
            Lost something?
            <br />
            You're in good company.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-7 text-white/70">
            From your favorite headphones to the keys you swear you just had.
            Start here.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/report/new?type=lost" className="button-gold">
              <Icon name="search" className="size-4" />I lost something
            </Link>
            <Link to="/report/new?type=found" className="button-light">
              <Icon name="plus" className="size-4" />I found something
            </Link>
          </div>
        </div>
        <div className="discovery-art" aria-hidden="true">
          <div className="discovery-orbit" />
          <div className="discovery-icon">
            <Icon name="keys" className="size-20" />
          </div>
          <span className="discovery-star">✦</span>
          <span className="discovery-art-label">
            A small post.
            <br />A big relief.
          </span>
        </div>
      </section></Reveal>
      <div className="quick-links">
        {([
          { to: '/search', icon: 'search', title: 'Follow a little clue', description: 'Find people, places, and belongings' },
          { to: '/messages', icon: 'chat', title: 'Keep in touch', description: 'Your conversations, all together' },
          { to: '/info', icon: 'building', title: 'Your familiar places', description: 'Explore your communities' },
        ] as const).map((item) => <Link key={item.to} to={item.to}>
          <span className="quick-link-icon"><Icon name={item.icon} /></span>
          <span><strong>{item.title}</strong><small>{item.description}</small></span>
          <Icon name="chevron" className="ml-auto size-3.5 shrink-0 opacity-50" />
        </Link>)}
      </div>
      <div className="mb-6 mt-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">A place to reconnect</p>
          <h2 className="text-3xl text-primary">Around your community</h2>
        </div>
        <Link
          to="/help"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground"
        >
          <Icon name="shield" className="size-4" />
          Tips for a safe return
        </Link>
      </div>
      <PostCollection feed={feed} />
    </AppShell>
  )
}
