import Logo from './Logo'
import { Link } from 'react-router-dom'

// Footer that appears on every page
export default function Footer() {
  return (
    <footer className="py-8 px-6 bg-card border-t border-border">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
        <Link to="/" aria-label="Lost and Found home">
          <Logo size="sm" />
        </Link>
        <nav
          aria-label="Footer navigation"
          className="flex items-center gap-5 text-xs text-muted-foreground"
        >
          <Link to="/loggedin" className="hover:text-primary">
            Discover
          </Link>
          <Link to="/messages" className="hover:text-primary">
            Chats
          </Link>
          <Link to="/profile" className="hover:text-primary">
            My profile
          </Link>
          <Link to="/help" className="hover:text-primary">
            Help & tips
          </Link>
        </nav>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Lost&Found. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
