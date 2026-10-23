import { Link } from 'react-router-dom'
import Card from '../../components/Card'
import FeedIcon from '../LoggedInPage/components/FeedIcon'
import { features } from './data/mockData'
import { PreviewLayout } from './components/PreviewUI'

export default function PreviewGallery() {
  return (
    <PreviewLayout
      title="Sprint 3 UI Preview Gallery"
      description="A shared starting point for the next chapter of Lost&Found."
      eyebrow="The next chapter · Seven interactive prototypes"
    >
      <section className="preview-hero">
        <div>
          <p className="preview-eyebrow">Made for your community</p>
          <h2>
            More ways to reconnect.
            <br />
            More reasons to belong.
          </h2>
          <p>
            Explore the ideas below. Try the interactions, imagine the
            possibilities, and help shape what we build next.
          </p>
        </div>
        <div className="preview-hero-count">
          <div className="preview-hero-number">07</div>
          <small>Ideas to explore</small>
        </div>
      </section>
      {['Core Lost & Found', 'Organization Management', 'Future Features'].map(
        (category, index) => (
          <section key={category} aria-labelledby={`group-${index}`}>
            <div className="preview-section-title">
              <h2 id={`group-${index}`}>{category}</h2>
              <span>0{index + 1} / Explore</span>
            </div>
            <div className={`preview-grid ${index > 0 ? 'two' : ''}`}>
              {features
                .filter((feature) => feature.category === category)
                .map((feature) => (
                  <Card key={feature.slug} className="preview-feature">
                    <span className="preview-feature-icon">
                      <FeedIcon name={feature.icon} className="size-6" />
                    </span>
                    <small>{feature.category}</small>
                    <h3>{feature.name}</h3>
                    <p>{feature.description}</p>
                    <Link
                      to={`/preview/${feature.slug}`}
                      aria-label={`Open ${feature.name} prototype`}
                    >
                      Open prototype{' '}
                      <FeedIcon name="arrow" className="size-4" />
                    </Link>
                  </Card>
                ))}
            </div>
          </section>
        ),
      )}
    </PreviewLayout>
  )
}
