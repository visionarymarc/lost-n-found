// Logo used throughout the landing page
function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  // Change the logo text/icon size depending on where it is used
  const textSize =
    size === 'lg' ? 'text-4xl' :
    size === 'md' ? 'text-2xl' :
    'text-xl'

  return (
    <div className="flex items-center gap-2">

      {/* LostNFound icon */}
      <svg
        width={size === 'lg' ? 44 : size === 'md' ? 32 : 24}
        height={size === 'lg' ? 44 : size === 'md' ? 32 : 24}
        viewBox="0 0 44 44"
        fill="none"
      >
        <circle cx="22" cy="22" r="22" fill="#1b3a8c" />

        <circle
          cx="16"
          cy="19"
          r="5"
          stroke="white"
          strokeWidth="2.5"
          fill="none"
        />

        <line
          x1="20"
          y1="23"
          x2="30"
          y2="33"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        <circle cx="30" cy="17" r="4" fill="#c8922a" />

        <line
          x1="30"
          y1="13"
          x2="30"
          y2="10"
          stroke="#c8922a"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {/* LostNFound text */}
      <span
        className={`${textSize} font-serif text-[var(--primary)] leading-none tracking-tight`}
      >
        Lost<span className="text-[var(--accent)]">&</span>Found
      </span>
    </div>
  )
}


// Navigation bar at the top of the landing page
function NavBar() {
  return (
    <header className="w-full bg-[var(--card)] border-b border-[var(--border)] sticky top-0 z-50">

      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

        <Logo size="sm" />

        <nav className="flex items-center gap-2">

          {/* Navigation will be connected later */}
          <button
            className="px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:text-[var(--primary)] transition-colors"
          >
            Log In
          </button>

          <button
            className="px-5 py-2 text-sm font-semibold rounded-[var(--radius)] bg-[var(--primary)] text-white hover:bg-[#152f70] transition-colors"
          >
            Sign Up
          </button>

        </nav>
      </div>
    </header>
  )
}


// Reusable card used in the feature section
function Card({
  children,
  className = ''
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-sm ${className}`}
    >
      {children}
    </div>
  )
}


// US-00 - Landing Page
function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">

      {/* Navigation */}
      <NavBar />


      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 bg-gradient-to-b from-[#e8edf8] to-[#f8f9fc]">

        <div className="mb-8">
          <Logo size="lg" />
        </div>

        <h1 className="text-5xl md:text-6xl font-serif text-[var(--primary)] max-w-2xl leading-tight mb-6">
          Reuniting people with what matters
        </h1>

        <p className="text-lg text-[var(--muted-foreground)] max-w-xl leading-relaxed mb-10">
          LostNFound is your university&apos;s centralized platform for
          managing lost and found items — fast, organized, and built for
          campus communities.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">

          <button
            className="px-8 py-3 rounded-[var(--radius)] bg-[var(--primary)] text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md"
          >
            Sign Up
          </button>

          <button
            className="px-8 py-3 rounded-[var(--radius)] bg-white text-[var(--primary)] font-semibold text-sm border border-[var(--border)] hover:border-[var(--primary)] transition-colors"
          >
            Log In
          </button>

        </div>
      </section>


      {/* Feature Section */}
      <section className="py-20 px-6 bg-[var(--card)]">

        <div className="max-w-5xl mx-auto">

          <h2 className="text-3xl font-serif text-center text-[var(--foreground)] mb-12">
            Designed for universities
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            <Card className="p-7">
              <div className="text-3xl mb-4">🏛️</div>

              <h3 className="font-serif text-xl text-[var(--foreground)] mb-2">
                Organization-based
              </h3>

              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                Each participating institution has its own secure, private
                LostNFound environment.
              </p>
            </Card>


            <Card className="p-7">
              <div className="text-3xl mb-4">🔍</div>

              <h3 className="font-serif text-xl text-[var(--foreground)] mb-2">
                Centralized search
              </h3>

              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                Students and staff can search a unified inventory of reported
                lost and found items.
              </p>
            </Card>


            <Card className="p-7">
              <div className="text-3xl mb-4">🔒</div>

              <h3 className="font-serif text-xl text-[var(--foreground)] mb-2">
                Secure & verified
              </h3>

              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                Only authorized organization representatives can register
                their institution on the platform.
              </p>
            </Card>

          </div>
        </div>
      </section>


      {/* Organization Registration Section */}
      <section className="py-16 px-6 bg-[var(--primary)]">

        <div className="max-w-3xl mx-auto text-center">

          <h2 className="text-3xl font-serif text-white mb-4">
            Bringing LostNFound to your institution?
          </h2>

          <p className="text-[#a8bcf0] mb-8 leading-relaxed">
            Authorized representatives can register their organization and
            get their campus portal up and running today.
          </p>

          <button
            className="px-8 py-3 rounded-[var(--radius)] bg-[var(--accent)] text-white font-semibold text-sm hover:bg-[#b07a20] transition-colors shadow-md"
          >
            Register Your Organization
          </button>

        </div>
      </section>


      {/* Footer */}
      <footer className="py-8 px-6 bg-[var(--card)] border-t border-[var(--border)]">

        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">

          <Logo size="sm" />

          <p className="text-xs text-[var(--muted-foreground)]">
            © {new Date().getFullYear()} LostNFound. All rights reserved.
          </p>

        </div>
      </footer>

    </div>
  )
}


// Allow App.tsx to import this page
export default LandingPage