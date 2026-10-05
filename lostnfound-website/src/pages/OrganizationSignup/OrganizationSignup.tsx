import { useState } from "react"
import Footer from "../../components/Footer"
import LoginNavbar from "../../components/LoginNavbar"
import Card from "../../components/Card"
import FormField from "../../components/FormField"
import { useNavigate } from "react-router-dom"

// US-05 - Register an Organization
function OrganizationSignup() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    orgName: '', orgEmail: '', orgPhoneNumber: '', officeRoomLocation: '', allowExternalEmail: false, adminFirstName: '', adminLastName: '', adminEmail: '', password: '', confirmPassword: ''
  })

  function handleSubmit() {

  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation Bar */}
      <LoginNavbar />
      <main className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <span className="inline-block px-3 py-1 bg-secondary text-primary text-xs font-semibold rounded-full mb-4 uppercase tracking-wide">
              For organization administrators
            </span>
            <h1 className="text-3xl font-serif text-primary mb-2">Register your Organization</h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
              Set up your organization's Lost&Found environment. Provide your organization details and administrator contact information.
            </p>
          </div>
          <Card className="p-8">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                  Organization details
                </h2>
                <div className="flex flex-col gap-4">
                  <FormField label="Organization name" id="orgName" placeholder="Example Organization" value={form.orgName} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      orgName: value
                    }))} />
                  <FormField label="Organization email / domain" id="orgEmail" type="email" placeholder="lostfound@exampleorg.com" value={form.orgEmail} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      orgEmail: value
                    }))} />
                  <FormField label="Organization phone number" id="orgPhoneNumber" type="tel" placeholder="5556461234" value={form.orgPhoneNumber} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      orgPhoneNumber: value
                    }))} />
                  <FormField label="Office Room Location" id="officeRoomLocation" placeholder="Room 123" value={form.officeRoomLocation} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      officeRoomLocation: value
                    }))} />
                </div>
              </div>
              <div>
                <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                  External Emails
                </h2>
                <label className="text-sm font-medium text-foreground flex gap-3">
                  <input className="w-5 h-5" type="checkbox" id="subscribe" name="subscribe" value="newsletter" onChange={(e) =>
                    setForm({
                      ...form,
                      allowExternalEmail: e.target.checked
                    })
                  } />
                  Accept registrations from external emails
                </label>
              </div>
              <hr className="border-border" />
              <div>
                <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                  Administrator Information
                </h2>
                <div className="flex flex-col gap-4">
                  <FormField label="Administrator first name" id="adminFirstName" placeholder="John" value={form.adminFirstName} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      adminFirstName: value
                    }))} />
                  <FormField label="Administrator last name" id="adminLastName" placeholder="Doe" value={form.adminLastName} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      adminLastName: value
                    }))} />
                  <FormField label="Administrator email" id="adminEmail" type="email" placeholder="johndoe@exampleorg.com" value={form.adminEmail} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      adminEmail: value
                    }))} />
                  <FormField label="Password" id="password" type="password" placeholder="johndoe@exampleorg.com" value={form.password} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      password: value
                    }))} />
                  <FormField label="Confirm password" id="confirmPassword" type="password" placeholder="Re-enter password" value={form.confirmPassword} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      confirmPassword: value
                    }))} />
                  <button className="px-8 py-3 rounded-(--radius) bg-primary text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md">
                    Sign Up
                  </button>
                  <p className="text-center text-xs text-muted-foreground">
                    Already registered?{' '}
                    <button type="button" onClick={() => navigate('/')} className="text-primary font-medium hover:underline">
                      Log in here
                    </button>
                  </p>
                </div>
              </div>
            </form>
          </Card>
        </div>
      </main>
      {/* Footer */}
      <Footer />
    </div>
  )
}

// Allows this page to be imported
export default OrganizationSignup