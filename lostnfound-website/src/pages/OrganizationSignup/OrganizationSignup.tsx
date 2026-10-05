import { useState } from "react"
import Footer from "../../components/Footer"
import LoginNavbar from "../../components/LoginNavbar"

// US-05 - Register an Organization
function OrganizationSignup() {
  const [form, setForm] = useState({
    orgName: '', orgEmail: '', repFirstName: '', repLastName: '', repEmail: '', password: '', confirm: ''
  })

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation Bar */}
      <LoginNavbar />
      <main className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-lg">
            <div className="text-center mb-8">
                <span className="inline-block px-3 py-1 bg-secondary text-primary text-xs font-semibold rounded-full mb-4 uppercase tracking-wide">
                For organization representatives
                </span>
                <h1 className="text-3xl font-serif text-primary mb-2">Register your organization</h1>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                Set up your institution's Lost&Found environment. Provide your organization details and representative contact information.
                </p>
            </div>
          </div>
      </main>
      {/* Footer */}
      <Footer />
    </div>
  )
}

// Allows this page to be imported
export default OrganizationSignup