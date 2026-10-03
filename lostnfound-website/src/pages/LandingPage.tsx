import { Card } from "../components/Card"
import { LandingNavbar } from "../components/LandingNavbar"
import { Logo } from "../components/Logo"

// US-00 - Landing Page
function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <LandingNavbar />
      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 bg-gradient-to-b from-[#e8edf8] to-[#f8f9fc]">
        <div className="mb-8">
          <Logo size="lg" />
        </div>
        <h1 className="text-5xl md:text-6xl font-serif text-[var(--primary)] max-w-2xl leading-tight mb-6">
          Reuniting people with what matters
        </h1>
        <p className="text-lg text-[var(--muted-foreground)] max-w-xl leading-relaxed mb-10">
          Lost&Found is your organization&apos;s centralized platform for
          managing lost and found items — fast, organized, and built for
          campus communities.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button className="px-8 py-3 rounded-[var(--radius)] bg-[var(--primary)] text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md">
            Sign Up
          </button>
          <button className="px-8 py-3 rounded-[var(--radius)] bg-white text-[var(--primary)] font-semibold text-sm border border-[var(--border)] hover:border-[var(--primary)] transition-colors">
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
                Lost&Found environment.
              </p>
            </Card>
            <Card className="p-7">
              <div className="text-3xl mb-4">🔍</div>
              <h3 className="font-serif text-xl text-[var(--foreground)] mb-2">
                Centralized search
              </h3>
              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                Users can search a unified inventory of reported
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
            Bringing Lost&Found to your organization?
          </h2>
          <p className="text-[#a8bcf0] mb-8 leading-relaxed">
            Authorized representatives can register their organization and
            get their portal up and running today.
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
            © {new Date().getFullYear()} Lost&Found. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}

// Allows App.tsx to import this page
export default LandingPage