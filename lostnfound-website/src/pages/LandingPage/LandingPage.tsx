import useReducedMotion from '../../hooks/useReducedMotion'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import AppHeader from '../../components/AppHeader'
import Footer from '../../components/Footer'
import Icon from '../../components/Icon'
import { motion } from 'motion/react'
import Reveal from '../../components/Reveal'
import SpotlightPanel from '../../components/SpotlightPanel'
import GradientText from '../../components/react-bits/GradientText'

export default function Welcome() {
  const { user } = useAuth()
  const reduced = useReducedMotion()
  return (
    <div className="landing-page">
      <a href="#welcome-content" className="skip-link">
        Skip to content
      </a>
      <AppHeader />
      <main id="welcome-content">
        <section className="landing-hero">
          <motion.div className="hero-copy" initial={reduced ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.65 }}>
            <p className="hero-kicker">
              <span className="kicker-dot" />
              Your community. A little closer.
            </p>
            <h1>
              Lost happens.
              <br />
              Found starts
              <br />
              <em><GradientText colors={['var(--gradient-start)', 'var(--gradient-end)', 'var(--gradient-start)']} animationSpeed={12}>with us.</GradientText></em>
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
            <a href="#how-it-works" className="hero-learn-link">See how it works <Icon name="arrow" className="size-3.5 rotate-90" /></a>
          </motion.div>
          <motion.div
            className="hero-art"
            role="img"
            aria-label="Illustration of everyday items finding their way home"
            initial={reduced ? false : { opacity: 0, y: 28, rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 0.12 }}
          >
            <div className="hero-scene" aria-hidden="true">
            <div className="hero-art-orbit" />
            <div className="hero-art-orbit orbit-inner" />
            <div className="community-preview">
              <div className="preview-topline"><span className="preview-mark"><Icon name="compass" /></span><span>THE COMMUNITY BOARD</span><span className="preview-live-dot" /></div>
              <div className="preview-title">Good things find<br />their way back.</div>
              <div className="preview-search"><Icon name="search" className="size-4" /><span>A familiar place to start looking</span></div>
              <div className="preview-categories"><span>All items</span><span>Lost</span><span>Found</span></div>
              <div className="preview-items">
                <div className="preview-item preview-found"><Icon name="headphones" className="size-14" /><span>FOUND</span><strong>Someone’s soundtrack.</strong><small><Icon name="pin" className="size-3" />The campus library</small></div>
                <div className="preview-item preview-lost"><Icon name="keys" className="size-14" /><span>LOST</span><strong>A way back home.</strong><small><Icon name="pin" className="size-3" />The student center</small></div>
              </div>
              <div className="preview-bottomline"><Icon name="shield" className="size-3.5" />A community that looks out for you</div>
            </div>
            <motion.div className="floating-reunion" whileHover={reduced ? undefined : { y: -6, rotate: -2 }}><span><Icon name="check" /></span><div><strong>A little help. A happy reunion.</strong><small>Small acts mean everything.</small></div></motion.div>
            <div className="floating-note"><Icon name="heart" className="size-4" />Better together.</div>
            </div>
          </motion.div>
        </section>
        <div className="landing-ribbon">
          <span><Icon name="building" className="size-4" />Your people, your places</span>
          <span><Icon name="shield" className="size-4" />Private conversations</span>
          <span><Icon name="heart" className="size-4" />A little kindness goes a long way</span>
        </div>
        <section id="how-it-works" className="landing-section">
          <Reveal className="section-intro">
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
          </Reveal>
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
              <Reveal key={step.n} delay={Number(step.n) * 0.06}><article className="step-card">
                <div className="flex items-center justify-between">
                  <span className="step-number">{step.n}</span>
                  <Icon name={step.icon} className="size-7 text-primary" />
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article></Reveal>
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
                    text: 'Add a face to your name, tell your story, and see your community activity at a glance.',
                    action: 'Visit your profile',
                  },
                ] as const
              ).map((feature) => (
                <Reveal key={feature.to}><SpotlightPanel className="feature-spotlight"><Link to={feature.to} className="feature-link">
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
                </Link></SpotlightPanel></Reveal>
              ))}
            </div>
          </div>
        </section>
        <section className="landing-section">
          <Reveal><div className="organization-cta">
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
          </div></Reveal>
        </section>
      </main>
      <Footer />
    </div>
  )
}
