import { useEffect, useState } from "react"
import Footer from "../../components/Footer"
import LoginNavbar from "../../components/LoginNavbar"
import Card from "../../components/Card"
import FormField from "../../components/FormField"
import { useNavigate } from "react-router-dom"
import { validateOrgSignupForm, type OrgSignupFormData, type OrgSignupFormValidationResult } from "../../utils/formValidation"

// US-05 - Register an Organization
function OrganizationSignup() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    orgName: '', orgEmail: '', orgPhoneNumber: '', officeRoomLocation: '', allowExternalEmail: false, adminFirstName: '', adminLastName: '', adminEmail: '', password: '', confirmPassword: ''
  })

  const [errors, setErrors] = useState<
    OrgSignupFormValidationResult["errors"]
  >({})

  const [touched, setTouched] = useState<
    Partial<Record<keyof OrgSignupFormData, boolean>>
  >({})

  const [isFormValid, setIsFormValid] = useState(false)

  useEffect(() => {
    const validationResult = validateOrgSignupForm({
      organizationName: form.orgName,
      organizationEmail: form.orgEmail,
      organizationPhoneNumber: form.orgPhoneNumber,
      officeRoomLocation: form.officeRoomLocation,
      adminFirstName: form.adminFirstName,
      adminLastName: form.adminLastName,
      adminEmail: form.adminEmail,
      password: form.password,
      confirmPassword: form.confirmPassword
    })

    setIsFormValid(validationResult.isValid)
  }, [form])

  // Validates form field when user exits out of them
  function handleBlur(field: keyof OrgSignupFormData) {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }))

    const validationResult = validateOrgSignupForm({
      organizationName: form.orgName,
      organizationEmail: form.orgEmail,
      organizationPhoneNumber: form.orgPhoneNumber,
      officeRoomLocation: form.officeRoomLocation,
      adminFirstName: form.adminFirstName,
      adminLastName: form.adminLastName,
      adminEmail: form.adminEmail,
      password: form.password,
      confirmPassword: form.confirmPassword
    })

    setErrors(prev => ({
      ...prev,
      [field]: validationResult.errors[field]
    }))
  }

  // This gets executed when user submits the form, it will call a backend function to register organization
  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault()

    const validationResult = validateOrgSignupForm({
      organizationName: form.orgName,
      organizationEmail: form.orgEmail,
      organizationPhoneNumber: form.orgPhoneNumber,
      officeRoomLocation: form.officeRoomLocation,
      adminFirstName: form.adminFirstName,
      adminLastName: form.adminLastName,
      adminEmail: form.adminEmail,
      password: form.password,
      confirmPassword: form.confirmPassword
    })

    setErrors(validationResult.errors)

    if (!validationResult.isValid) {
      return
    }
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
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <div>
                <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                  Organization details
                </h2>
                <div className="flex flex-col gap-4">
                  <FormField label="Organization name" id="orgName" placeholder="Example Organization" value={form.orgName} error={touched.organizationName ? errors.organizationName : undefined} onBlur={() => handleBlur("organizationName")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      orgName: value
                    }))} />
                  <FormField label="Organization email / domain" id="orgEmail" type="email" placeholder="lostfound@exampleorg.com" value={form.orgEmail} error={touched.organizationEmail ? errors.organizationEmail : undefined} onBlur={() => handleBlur("organizationEmail")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      orgEmail: value
                    }))} />
                  <FormField label="Organization phone number" id="orgPhoneNumber" type="tel" placeholder="5556461234" value={form.orgPhoneNumber} error={touched.organizationPhoneNumber ? errors.organizationPhoneNumber : undefined} onBlur={() => handleBlur("organizationPhoneNumber")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      orgPhoneNumber: value
                    }))} />
                  <FormField label="Office Room Location" id="officeRoomLocation" placeholder="Room 123" value={form.officeRoomLocation} error={touched.officeRoomLocation ? errors.officeRoomLocation : undefined} onBlur={() => handleBlur("officeRoomLocation")} onChange={(value) =>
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
                  <FormField label="Administrator first name" id="adminFirstName" placeholder="John" value={form.adminFirstName} error={touched.adminFirstName ? errors.adminFirstName : undefined} onBlur={() => handleBlur("adminFirstName")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      adminFirstName: value
                    }))} />
                  <FormField label="Administrator last name" id="adminLastName" placeholder="Doe" value={form.adminLastName} error={touched.adminLastName ? errors.adminLastName : undefined} onBlur={() => handleBlur("adminLastName")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      adminLastName: value
                    }))} />
                  <FormField label="Administrator email" id="adminEmail" type="email" placeholder="johndoe@exampleorg.com" value={form.adminEmail} error={touched.adminEmail ? errors.adminEmail : undefined} onBlur={() => handleBlur("adminEmail")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      adminEmail: value
                    }))} />
                  <FormField label="Password" id="password" type="password" placeholder="johndoe@exampleorg.com" value={form.password} error={touched.password ? errors.password : undefined} onBlur={() => handleBlur("password")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      password: value
                    }))} />
                  <FormField label="Confirm password" id="confirmPassword" type="password" placeholder="Re-enter password" value={form.confirmPassword} error={touched.confirmPassword ? errors.confirmPassword : undefined} onBlur={() => handleBlur("confirmPassword")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      confirmPassword: value
                    }))} />
                  <button disabled={!isFormValid} className="px-8 py-3 rounded-(--radius) bg-primary text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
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