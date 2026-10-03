import Logo from "../../../components/Logo";

// Navigation bar at the top of the landing page
export default function LandingNavbar() {
  return (
    <header className="w-full bg-[var(--card)] border-b border-[var(--border)] sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Logo size="sm" />
        <nav className="flex items-center gap-2">
          {/* Navigation will be connected later */}
          <button className="px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:text-[var(--accent)] transition-colors">
            Log In
          </button>
          <button className="px-5 py-2 text-sm font-semibold rounded-[var(--radius)] bg-[var(--primary)] text-white hover:bg-[#152f70] transition-colors">
            Sign Up
          </button>
        </nav>
      </div>
    </header>
  )
}