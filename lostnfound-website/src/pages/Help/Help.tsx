import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import AppShell from '../../components/AppShell'
import AppHeader from '../../components/AppHeader'
import Footer from '../../components/Footer'
import Icon from '../../components/Icon'

export default function Help() {
  const { user } = useAuth()
  const content = (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">A little guidance goes a long way</p>
          <h1>Let's bring it home.</h1>
          <p>Your guide to finding, sharing, and returning with care.</p>
        </div>
        <Link to="/report/new" className="button-primary">
          <Icon name="plus" className="size-4" />
          Post an item
        </Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        {(
          [
            {
              icon: 'search',
              title: 'Lost something?',
              body: 'Retrace your steps, browse your community, and create a post with the last place and date you remember.',
            },
            {
              icon: 'heart',
              title: 'Found something?',
              body: 'Describe the item, keep a unique detail private, and hand valuable or sensitive belongings to your organization’s office.',
            },
            {
              icon: 'chat',
              title: 'Making a return?',
              body: 'Ask for a detail only the owner would know. Meet in a public place or arrange a handoff through your organization.',
            },
          ] as const
        ).map((tip) => (
          <section key={tip.title} className="surface p-6">
            <span className="feature-link-icon">
              <Icon name={tip.icon} />
            </span>
            <h2 className="mt-5 text-2xl text-primary">{tip.title}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {tip.body}
            </p>
          </section>
        ))}
      </div>
      <section className="surface mt-7 p-6 sm:p-8">
        <p className="eyebrow mb-2">THE LITTLE DETAILS</p>
        <h2 className="mb-6 text-3xl text-primary">
          Good questions. Helpful answers.
        </h2>
        {[
          [
            'How do I join my community?',
            'Your organization’s administrator needs to add your account as an active member. Adding a school or workplace to your profile does not create a membership. Contact your campus or workplace lost-and-found office for access.',
          ],
          [
            'Who can see my posts?',
            'Posts are visible to active members of the organization you choose. They are not a public directory. In Discover, choose “My posts” to see your own posts from communities where you still have active access.',
          ],
          [
            'How do I start a chat?',
            'Find an active item in Discover and select “Message about this item.” Its author receives the conversation in Chats. Only the two participants can read or send messages in that conversation.',
          ],
          [
            'How do I upload a profile photo?',
            'Open My profile, select Edit profile, and upload a JPG, PNG, or WebP image under 5 MB. You can preview or remove it before saving. Your name and photo are visible to signed-in members; your other profile details are private.',
          ],
          [
            'What should I leave out of a post?',
            'Keep home addresses, identity-document numbers, passwords, and other sensitive information out of descriptions. Leave one distinguishing detail out so the owner can use it to verify the item.',
          ],
          [
            'What happens when an item is returned?',
            'Open Discover, choose “My posts,” find the item, and select “Mark resolved.” The post stays in your history, and new conversations cannot be started from it. You can reopen the post if needed.',
          ],
          [
            'Why can’t I see an item or send a message?',
            'Check your connection and make sure you are signed in to the correct account. Community membership must be active to browse or create posts. Your organization’s administrator can help with membership access.',
          ],
        ].map(([title, body]) => (
          <details key={title} className="faq-item">
            <summary>
              {title}
              <Icon name="plus" className="size-4" />
            </summary>
            <p>{body}</p>
          </details>
        ))}
      </section>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-secondary p-6">
        <div>
          <h2 className="text-2xl text-primary">Need a real person?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your organization’s lost-and-found office is a good place to start.
          </p>
        </div>
        <Link to="/info" className="button-secondary">
          Community contacts
          <Icon name="arrow" className="size-4" />
        </Link>
      </div>
    </>
  )
  return user ? (
    <AppShell>{content}</AppShell>
  ) : (
    <div>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-5 py-12">{content}</main>
      <Footer />
    </div>
  )
}
