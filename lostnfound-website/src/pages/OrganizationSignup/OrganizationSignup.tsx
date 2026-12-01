import TermsAgreement from '../../components/TermsAgreement'
import Footer from '../../components/Footer'
import LoginNavbar from '../../components/LoginNavbar'
import Card from '../../components/Card'
import FormField from '../../components/FormField'

import { useNavigate } from 'react-router-dom'
import { useState } from 'react'

import {
  validateOrgSignupForm,
  type OrgSignupFormData,
  type OrgSignupFormValidationResult,
} from '../../utils/formValidation'

import { functions } from '../../firebase/config'
import PhoneFormField from '../../components/PhoneFormField'
import LoadingStateCard from '../../components/LoadingStateCard'
import { FunctionsError, httpsCallable } from 'firebase/functions'

interface RegisterOrganizationData {
  organizationName: string
  organizationEmail: string
  organizationPhoneNumber: string
  officeRoomLocation: string
  allowExternalEmail: boolean
  adminFirstName: string
  adminLastName: string
  adminEmail: string
  adminPassword: string
}

interface RegisterOrganizationResponse {
  success: boolean
}

const createOrganization = httpsCallable<
  RegisterOrganizationData,
  RegisterOrganizationResponse
>(functions, 'registerOrganization')

// US-05 - Register an Organization
function OrganizationSignup() {
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsError, setTermsError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [orgCreated, setOrgCreated] = useState(false)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    orgName: '',
    orgEmail: '',
    orgPhoneNumber: '',
    officeRoomLocation: '',
    allowExternalEmail: false,
    adminFirstName: '',
    adminLastName: '',
    adminEmail: '',
    password: '',
    confirmPassword: '',
  })

  const [errors, setErrors] = useState<OrgSignupFormValidationResult['errors']>(
    {},
  )

  const [touched, setTouched] = useState<
    Partial<Record<keyof OrgSignupFormData, boolean>>
  >({})

  const isFormValid = validateOrgSignupForm({
    organizationName: form.orgName,
    organizationEmail: form.orgEmail,
    organizationPhoneNumber: form.orgPhoneNumber,
    officeRoomLocation: form.officeRoomLocation,
    adminFirstName: form.adminFirstName,
    adminLastName: form.adminLastName,
    adminEmail: form.adminEmail,
    password: form.password,
    confirmPassword: form.confirmPassword,
    allowExternalEmail: form.allowExternalEmail,
    orgEmailDomain: form.orgEmail.split('@').pop() ?? '',
  }).isValid

  // Validates form field when user exits out of them
  function handleBlur(field: keyof OrgSignupFormData) {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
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
      confirmPassword: form.confirmPassword,
      allowExternalEmail: form.allowExternalEmail,
      orgEmailDomain: form.orgEmail.split('@').pop() ?? '',
    })

    setErrors((prev) => ({
      ...prev,
      [field]: validationResult.errors[field],
    }))
  }

  // This gets executed when user submits the form, it will call a backend function to register organization
  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()

    // Clear previous submission errors.
    setSubmitError('')

    // Prevent duplicate submissions.
    if (isSubmitting) return

    if (!termsAccepted) {
      setTermsError('Please agree to the Terms of Service before registering.')
      return
    }

    // Validate all form fields before contacting Firebase
    const validationResult = validateOrgSignupForm({
      organizationName: form.orgName,
      organizationEmail: form.orgEmail,
      organizationPhoneNumber: form.orgPhoneNumber,
      officeRoomLocation: form.officeRoomLocation,
      adminFirstName: form.adminFirstName,
      adminLastName: form.adminLastName,
      adminEmail: form.adminEmail,
      password: form.password,
      confirmPassword: form.confirmPassword,
      allowExternalEmail: form.allowExternalEmail,
      orgEmailDomain: form.orgEmail.split('@').pop() ?? '',
    })

    setErrors(validationResult.errors)

    if (!validationResult.isValid) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await createOrganization({
        organizationName: form.orgName.trim(),
        organizationEmail: form.orgEmail.trim(),
        organizationPhoneNumber: form.orgPhoneNumber.trim(),
        officeRoomLocation: form.officeRoomLocation.trim(),
        allowExternalEmail: form.allowExternalEmail,
        adminFirstName: form.adminFirstName.trim(),
        adminLastName: form.adminLastName.trim(),
        adminEmail: form.adminEmail.trim(),
        adminPassword: form.password,
      })

      if (result.data && result.data.success === true) {
        setIsSubmitting(false)
        setOrgCreated(true)
      }
    } catch (error) {
      if (error instanceof FunctionsError) {
        setIsSubmitting(false)
        setSubmitError(error.message)
      } else {
        setIsSubmitting(false)
        setSubmitError('An unexpected error occurred')
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation Bar */}
      <LoginNavbar navigationDisabled={isSubmitting} />
      <main className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <span className="inline-block px-3 py-1 bg-secondary text-primary text-xs font-semibold rounded-full mb-4 uppercase tracking-wide">
              For organization administrators
            </span>
            <h1 className="text-3xl font-serif text-primary mb-2">
              Register your Organization
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
              Set up your organization's Lost&Found environment. Provide your
              organization details and administrator contact information.
            </p>
          </div>
          {/* Shows loading when user attempts to register organization*/}
          {isSubmitting && submitError.trim().length === 0 && !orgCreated ? (
            <LoadingStateCard
              header="Submitting your Registration"
              body="This will only take a moment"
            />
          ) : !orgCreated && submitError.trim().length > 0 ? (
            <Card className="p-8">
              <div
                role="status"
                aria-live="polite"
                className="min-h-76 flex flex-col items-center justify-center text-center"
              >
                <div className="relative w-14 h-7 mb-6" aria-hidden="true">
                  <span className="text-4xl">❌</span>
                </div>
                <h2 className="text-2xl font-serif text-primary mb-2">
                  Registration Failed
                </h2>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    {submitError}
                  </p>
                  <button
                    className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-primary-foreground hover:bg-(--primary-hover) transition-colors"
                    onClick={() => {
                      setSubmitError('')
                    }}
                  >
                    OK
                  </button>
                </div>
              </div>
            </Card>
          ) : orgCreated && submitError.trim().length === 0 && !isSubmitting ? (
            <Card className="p-8">
              <div
                role="status"
                aria-live="polite"
                className="min-h-76 flex flex-col items-center justify-center text-center"
              >
                <div className="relative w-14 h-7 mb-6" aria-hidden="true">
                  <span className="text-4xl">✅</span>
                </div>
                <h2 className="text-2xl font-serif text-primary mb-2">
                  Organization Registered
                </h2>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    <strong>{form.orgName}</strong> was successfully registered.
                  </p>
                  <button
                    className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-primary-foreground hover:bg-(--primary-hover) transition-colors"
                    onClick={() => {
                      setOrgCreated(false)
                      navigate('/login')
                    }}
                  >
                    OK
                  </button>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="p-8">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-5"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground">
                      Organization details
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('/')}
                      aria-label="Return to landing page"
                      title="Return to landing page"
                      className="flex items-center justify-center w-8 h-8 rounded-full text-muted-foreground hover:bg-secondary hover:text-primary transition-colors"
                    >
                      <span className="text-2xl leading-none -translate-y-px">
                        &times;
                      </span>
                    </button>
                  </div>
                  <div className="flex flex-col gap-4">
                    <FormField
                      label="Organization name"
                      id="orgName"
                      placeholder="Example Organization"
                      value={form.orgName}
                      error={
                        touched.organizationName
                          ? errors.organizationName
                          : undefined
                      }
                      onBlur={() => handleBlur('organizationName')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          orgName: value,
                        }))
                      }
                    />
                    <FormField
                      label="Organization email / domain"
                      id="orgEmail"
                      type="email"
                      placeholder="lostfound@exampleorg.com"
                      value={form.orgEmail}
                      error={
                        touched.organizationEmail
                          ? errors.organizationEmail
                          : undefined
                      }
                      onBlur={() => handleBlur('organizationEmail')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          orgEmail: value,
                        }))
                      }
                    />
                    <PhoneFormField
                      label="Organization phone number"
                      id="orgPhoneNumber"
                      placeholder="(631) 111-2222"
                      value={form.orgPhoneNumber}
                      error={
                        touched.organizationPhoneNumber
                          ? errors.organizationPhoneNumber
                          : undefined
                      }
                      onBlur={() => handleBlur('organizationPhoneNumber')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          orgPhoneNumber: value,
                        }))
                      }
                    />
                    <FormField
                      label="Office Room Location"
                      id="officeRoomLocation"
                      placeholder="Room 123"
                      value={form.officeRoomLocation}
                      error={
                        touched.officeRoomLocation
                          ? errors.officeRoomLocation
                          : undefined
                      }
                      onBlur={() => handleBlur('officeRoomLocation')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          officeRoomLocation: value,
                        }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                    External Emails
                  </h2>
                  <label className="text-sm font-medium text-foreground flex gap-3">
                    <input
                      className="w-5 h-5"
                      type="checkbox"
                      id="subscribe"
                      name="subscribe"
                      value="newsletter"
                      onChange={(e) => {
                        setForm({
                          ...form,
                          allowExternalEmail: e.target.checked,
                        })
                        handleBlur('adminEmail')
                      }}
                    />
                    Accept registrations from external emails
                  </label>
                </div>
                <hr className="border-border" />
                <div>
                  <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                    Administrator Information
                  </h2>
                  <div className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        label="First name"
                        id="adminFirstName"
                        placeholder="John"
                        value={form.adminFirstName}
                        error={
                          touched.adminFirstName
                            ? errors.adminFirstName
                            : undefined
                        }
                        onBlur={() => handleBlur('adminFirstName')}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            adminFirstName: value,
                          }))
                        }
                      />
                      <FormField
                        label="Last name"
                        id="adminLastName"
                        placeholder="Doe"
                        value={form.adminLastName}
                        error={
                          touched.adminLastName
                            ? errors.adminLastName
                            : undefined
                        }
                        onBlur={() => handleBlur('adminLastName')}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            adminLastName: value,
                          }))
                        }
                      />
                    </div>
                    <FormField
                      label="Administrator email"
                      id="adminEmail"
                      type="email"
                      placeholder="johndoe@exampleorg.com"
                      value={form.adminEmail}
                      error={touched.adminEmail ? errors.adminEmail : undefined}
                      onBlur={() => handleBlur('adminEmail')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          adminEmail: value,
                        }))
                      }
                    />
                    <FormField
                      label="Password"
                      id="password"
                      type="password"
                      placeholder="At least 6 characters"
                      value={form.password}
                      error={touched.password ? errors.password : undefined}
                      onBlur={() => handleBlur('password')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          password: value,
                        }))
                      }
                    />
                    <FormField
                      label="Confirm password"
                      id="confirmPassword"
                      type="password"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      error={
                        touched.confirmPassword
                          ? errors.confirmPassword
                          : undefined
                      }
                      onBlur={() => handleBlur('confirmPassword')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          confirmPassword: value,
                        }))
                      }
                    />
                    {submitError && (
                      <p role="alert" className="text-sm text-red-600">
                        {submitError}
                      </p>
                    )}
                    <TermsAgreement
                      variant="general"
                      checked={termsAccepted}
                      onChange={(checked) => {
                        setTermsAccepted(checked)
                        setTermsError('')
                      }}
                      disabled={isSubmitting}
                      error={termsError}
                    />
                    <button
                      type="submit"
                      disabled={!isFormValid || isSubmitting || !termsAccepted}
                      className="px-8 py-3 rounded-(--radius) bg-primary text-primary-foreground font-semibold text-sm hover:bg-(--primary-hover) transition-colors shadow-md disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? 'Registering...' : 'Sign Up'}
                    </button>
                    <p className="text-center text-xs text-muted-foreground">
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="text-primary font-medium hover:underline cursor-pointer"
                      >
                        Log in here
                      </button>
                    </p>
                  </div>
                </div>
              </form>
            </Card>
          )}
        </div>
      </main>
      {/* Footer */}
      <Footer />
    </div>
  )
}

// Allows this page to be imported
export default OrganizationSignup
