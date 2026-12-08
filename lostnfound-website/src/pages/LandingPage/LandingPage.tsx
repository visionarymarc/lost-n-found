import useReducedMotion from '../../hooks/useReducedMotion'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import AppHeader from '../../components/AppHeader'
import Footer from '../../components/Footer'
import Icon from '../../components/Icon'
import { motion } from 'motion/react'
import Reveal from '../../components/Reveal'
import ExampleBoard from './ExampleBoard'
import './landing.css'

export default function Welcome() {
  const { user } = useAuth()
  const reduced = useReducedMotion()
  return (
    <div className="landing-page">
      <a href="#welcome-content" className="skip-link">Skip to content</a>
      <AppHeader />
      <main id="welcome-content">
        <section className="landing-hero">
          <motion.div className="hero-copy" initial={reduced ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.4 }}>
            <span className="welcome-kicker"><Icon name="building" className="size-4" />For campuses & workplaces</span>
            <h1>Your organization's <br /><em>lost & found.</em></h1>
            <p className="hero-description">Report lost or found items and contact members of your organization.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? '/loggedin' : '/signup'} className="button-primary !px-6 !py-4">
                {user ? 'Browse items' : 'Create an account'}
              </Link>
              <Link to="/report/new?type=found" className="button-secondary !px-6 !py-4">Report a found item</Link>
            </div>
            <a href="#how-it-works" className="hero-learn-link">How it works<Icon name="arrow" className="size-3.5 rotate-90" /></a>
          </motion.div>
          <ExampleBoard />
        </section>
        <section id="how-it-works" className="landing-section">
          <div className="section-intro"><h2>How it works</h2></div>
          <div className="steps-grid">
            {([
              { n: '01', icon: 'edit', title: 'Post an item', text: 'Add a description, location, and date for an item you lost or found.' },
              { n: '02', icon: 'search', title: 'Search for a match', text: 'Filter your organization’s posts by item, category, or location.' },
              { n: '03', icon: 'chat', title: 'Arrange a return', text: 'Message the author, verify the item, and agree on a pickup.' },
            ] as const).map((step) => <Reveal key={step.n}><article className="step-card">
              <Icon name={step.icon} className="welcome-step-icon" />
              <h3>{step.title}</h3><p>{step.text}</p>
            </article></Reveal>)}
          </div>
        </section>
        <section className="landing-section">
          <Reveal><div className="organization-cta">
            <div>
              <h2>Register your organization</h2>
              <p>Manage lost and found reports for your campus or workplace.</p>
              <Link to="/org-signup" className="button-gold mt-7">Register organization</Link>
            </div>
            <div className="organization-art" aria-hidden="true"><Icon name="building" className="size-28" /></div>
          </div></Reveal>
        </section>
      </main>
      <Footer />
    </div>
  )
}
