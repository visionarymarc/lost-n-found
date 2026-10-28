import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import AppHeader from '../../components/AppHeader'
import Footer from '../../components/Footer'
import Icon from '../../components/Icon'

export default function Welcome() {
  const { user } = useAuth()
  return (
    <div className="landing-page">
      <a href="#welcome-content" className="skip-link">
        Skip to content
      </a>
      <AppHeader />
      <main id="welcome-content">
        <section className="landing-hero">
          <div className="hero-copy">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-2 rounded-full bg-accent" />
              Small acts. Happy reunions.
            </p>
            <h1>
              Lost happens.
              <br />
              Found starts
              <br />
              <em>with us.</em>
            </h1>
            <p className="hero-description">
              Your favorite things deserve a way back. Connect with your campus,
              find what’s missing, and make someone’s day a little better.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={user ? '/loggedin' : '/signup'}
                className="button-primary !px-6 !py-4"
              >
                {user ? 'Explore your community' : 'Find your community'}
                <Icon name="arrow" className="size-4" />
              </Link>
              <Link
                to="/report/new?type=found"
                className="button-secondary !px-6 !py-4"
              >
                I found something
                <Icon name="plus" className="size-4" />
              </Link>
            </div>
            <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
              <Icon name="shield" className="size-4 text-primary" />
              Made for campuses, workplaces, and the people in them.
            </p>
          </div>
          <div
            className="hero-art"
            aria-label="Illustration of everyday items finding their way home"
          >
            <div className="hero-art-orbit" />
            <div className="hero-art-orbit orbit-inner" />
            <span className="hero-spark spark-top">✦</span>
            <span className="hero-spark spark-bottom">✦</span>
            <div className="hero-note">
              <span className="eyebrow">THE LITTLE THINGS</span>
              <h2>
                More than just
                <br />a <em>thing.</em>
              </h2>
              <p>A whole lot of meaning.</p>
            </div>
            <div className="illustrated-item item-headphones">
              <Icon name="headphones" className="size-20" />
              <span>Your daily soundtrack.</span>
            </div>
            <div className="illustrated-item item-keys">
              <Icon name="keys" className="size-16" />
              <span>Your way home.</span>
            </div>
            <div className="illustrated-item item-bag">
              <Icon name="bag" className="size-20" />
              <span>Your everyday sidekick.</span>
            </div>
            <div className="hero-reunion">
              <span>
                <Icon name="check" className="size-4" />
              </span>
              A little help goes a long way.
            </div>
          </div>
        </section>
        <div className="landing-ribbon">
          <span>Less searching.</span>
          <span aria-hidden="true">✦</span>
          <span>More connecting.</span>
          <span aria-hidden="true">✦</span>
          <span>Better together.</span>
        </div>
        <section id="how-it-works" className="landing-section">
          <div className="section-intro">
            <p className="eyebrow">FROM “OH NO” TO “THERE IT IS”</p>
            <h2>
              A happy reunion,
              <br />
              one small step at a time.
            </h2>
            <p>
              No complicated process. Just good people helping each other find
              what matters.
            </p>
          </div>
          <div className="steps-grid">
            {(
              [
                {
                  n: '01',
                  icon: 'edit',
                  title: 'Tell the little story.',
                  text: 'Post what you lost or found. A place, a date, and a few details can make all the difference.',
                },
                {
                  n: '02',
                  icon: 'search',
                  title: 'Find a familiar clue.',
                  text: 'Browse your community’s posts. Search by item, category, or location to narrow things down.',
                },
                {
                  n: '03',
                  icon: 'chat',
                  title: 'Say hello. Bring it home.',
                  text: 'Chat privately about an item, confirm the details, and arrange a safe return.',
                },
              ] as const
            ).map((step) => (
              <article key={step.n} className="step-card">
                <div className="flex items-center justify-between">
                  <span className="step-number">{step.n}</span>
                  <Icon name={step.icon} className="size-7 text-primary" />
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="landing-feature-section">
          <div className="landing-section !py-0">
            <div className="section-intro">
              <p className="eyebrow">A PLACE FOR YOU AND YOUR PEOPLE</p>
              <h2>A little more connected.</h2>
            </div>
            <div className="feature-link-grid">
              {(
                [
                  {
                    to: '/loggedin',
                    icon: 'compass',
                    label: 'Explore together',
                    title: 'Your community, in one place.',
                    text: 'Real posts from the organizations you belong to. A familiar place to start looking.',
                    action: 'Browse items',
                  },
                  {
                    to: '/messages',
                    icon: 'chat',
                    label: 'Keep the conversation going',
                    title: 'From a message to a reunion.',
                    text: 'A dedicated inbox for every little lead. Stay connected with the people helping you.',
                    action: 'Open chats',
                  },
                  {
                    to: '/profile',
                    icon: 'user',
                    label: 'Make yourself at home',
                    title: 'A profile that feels like you.',
                    text: 'Add a face to your name, tell your story, and keep all your posts close at hand.',
                    action: 'Visit your profile',
                  },
                ] as const
              ).map((feature) => (
                <Link to={feature.to} key={feature.to} className="feature-link">
                  <span className="feature-link-icon">
                    <Icon name={feature.icon} className="size-6" />
                  </span>
                  <p className="eyebrow mt-7">{feature.label}</p>
                  <h3>{feature.title}</h3>
                  <p className="feature-description">{feature.text}</p>
                  <span className="feature-action">
                    {feature.action}
                    <Icon name="arrow" className="size-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="landing-section">
          <div className="organization-cta">
            <div>
              <p className="eyebrow !text-[#d4b674]">
                BETTER TOGETHER, BY DESIGN
              </p>
              <h2>
                Bring your people
                <br />a little closer.
              </h2>
              <p>
                Give your organization a shared home for lost belongings and
                happy reunions.
              </p>
              <Link to="/org-signup" className="button-gold mt-7">
                Register your organization
                <Icon name="arrow" className="size-4" />
              </Link>
            </div>
            <div className="organization-art" aria-hidden="true">
              <Icon name="building" className="size-28" />
              <span>
                Good things happen
                <br />
                when we look out
                <br />
                for each other.
              </span>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
