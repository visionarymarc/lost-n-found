import LoginNavbar from "../../components/LoginNavbar"
import Logo from "../../components/Logo"
import Footer from "../../components/Footer"
import { useNavigate } from "react-router-dom"
import FeatureCard from "./components/FeatureCard"

// US-00 - Landing Page
function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation Bar */}
      <LoginNavbar />
      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 bg-linear-to-b from-[#e8edf8] to-[#f8f9fc]">
        <div className="mb-8">
          <Logo size="lg" />
        </div>
        <h1 className="text-5xl md:text-6xl font-serif text-primary max-w-2xl leading-tight mb-6">
          Reuniting people with what matters
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl leading-relaxed mb-10">
          Lost&Found is your organization&apos;s centralized platform for
          managing lost and found items — fast, organized, and built for
          campus communities.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button className="px-8 py-3 rounded-(--radius) bg-primary text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md cursor-pointer"
                  onClick={() => navigate("/signup")}>
            Sign Up
          </button>
          <button className="px-8 py-3 rounded-(--radius) bg-white text-primary font-semibold text-sm border border-border hover:border-primary transition-colors cursor-pointer"
                  onClick={() => navigate("/login")}>
            Log In
          </button>
        </div>
      </section>
      {/* Feature Section */}
      <section className="py-20 px-6 bg-card">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-serif text-center text-foreground mb-12">
            Designed for organizations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard icon="🏛️" title="Organization-based" description="Each participating organization has its own secure, private Lost&Found environment." cardPadding="p-7" />
            <FeatureCard icon="🔍" title="Centralized search" description="Users can search a unified inventory of reported lost and found items." cardPadding="p-7" />
            <FeatureCard icon="🔒" title="Secure & verified" description="Only authorized organization administrators can register their institution on the platform" cardPadding="p-7" />
          </div>
        </div>
      </section>
      {/* Organization Registration Section */}
      <section className="py-16 px-6 bg-primary">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-serif text-white mb-4">
            Bringing Lost&Found to your organization?
          </h2>
          <p className="text-[#a8bcf0] mb-8 leading-relaxed">
            Authorized administrators can register their organization and
            get their portal up and running today.
          </p>
          <button onClick={() => navigate('/org-signup')} className="px-8 py-3 rounded-(--radius) bg-accent text-white font-semibold text-sm hover:bg-[#b07a20] transition-colors shadow-md cursor-pointer">
            Register Your Organization
          </button>
        </div>
      </section>
      {/* Footer */}
      <Footer />
    </div>
  )
}

// Allows this page to be imported
export default LandingPage