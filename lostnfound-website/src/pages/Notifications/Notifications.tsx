import AppShell from '../../components/AppShell'
import FeedbackState from '../../components/FeedbackState'
import Icon from '../../components/Icon'
import { Link } from 'react-router-dom'

export default function Notifications() {
  return (
    <AppShell>
      <div className="page-heading">
        <div>
          <p className="eyebrow mb-2">GOOD THINGS, RIGHT ON TIME</p>
          <h1>Notifications</h1>
          <p>Your community updates and conversation activity.</p>
        </div>
        <span className="member-chip"><Icon name="bell" className="size-4" />Notifications</span>
      </div>
      <FeedbackState title="You're all caught up" description="Community and chat notifications will appear here. This inbox is ready for updates." icon="bell">
        <Link to="/loggedin" className="button-primary">Browse your community<Icon name="arrow" className="size-4" /></Link>
        <Link to="/messages" className="button-secondary">View chats<Icon name="chat" className="size-4" /></Link>
      </FeedbackState>
    </AppShell>
  )
}
