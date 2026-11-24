import TermsAgreement from '../../components/TermsAgreement'
import { useState } from 'react'
import { functions } from '../../firebase/config'
import { useNavigate } from 'react-router-dom'
import LoginNavbar from '../../components/LoginNavbar.tsx'
import Card from '../../components/Card.tsx'
import FormField from '../../components/FormField.tsx'
import Footer from '../../components/Footer.tsx'
import { FunctionsError, httpsCallable } from 'firebase/functions'
import {
  validateUserSignupForm,
  type UserSignupFormData,
  type UserSignupFormValidationResult,
} from '../../utils/formValidation.ts'
import LoadingStateCard from '../../components/LoadingStateCard.tsx'

export interface UserSignupData {
  userFirstName: string
  userLastName: string
  userEmail: string
  userPassword: string
}

export interface UserSignupResponse {
  success: boolean
}

const registerUser = httpsCallable<UserSignupData, UserSignupResponse>(
  functions,
  'registerUser',
)

export default function UserSignup() {
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsError, setTermsError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [userCreated, setUserCreated] = useState(false)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    userFirstName: '',
    userLastName: '',
    userEmail: '',
    password: '',
    confirmPassword: '',
  })

  const [errors, setErrors] = useState<
    UserSignupFormValidationResult['errors']
  >({})

  const [touched, setTouched] = useState<
    Partial<Record<keyof UserSignupFormData, boolean>>
  >({})

  const isFormValid = validateUserSignupForm({
    userFirstName: form.userFirstName,
    userLastName: form.userLastName,
    userEmail: form.userEmail,
    password: form.password,
    confirmPassword: form.confirmPassword,
  }).isValid

  function handleBlur(field: keyof UserSignupFormData) {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }))

    const validationResult = validateUserSignupForm({
      userFirstName: form.userFirstName,
      userLastName: form.userLastName,
      userEmail: form.userEmail,
      password: form.password,
      confirmPassword: form.confirmPassword,
    })

    setErrors((prev) => ({
      ...prev,
      [field]: validationResult.errors[field],
    }))
  }

  // This gets executed when user submits the form, it will call a backend function to register user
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
    const validationResult = validateUserSignupForm({
      userFirstName: form.userFirstName,
      userLastName: form.userLastName,
      userEmail: form.userEmail,
      password: form.password,
      confirmPassword: form.confirmPassword,
    })

    setErrors(validationResult.errors)

    if (!validationResult.isValid) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await registerUser({
        userFirstName: form.userFirstName.trim(),
        userLastName: form.userLastName.trim(),
        userEmail: form.userEmail.trim(),
        userPassword: form.password,
      })

      if (result.data && result.data.success === true) {
        setIsSubmitting(false)
        setUserCreated(true)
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
      <LoginNavbar navigationDisabled={isSubmitting} />
      <main className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-serif text-primary mb-2">
              Create your Account
            </h1>
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <button
                disabled={isSubmitting}
                onClick={() => navigate('/login')}
                className="text-primary font-medium hover:underline cursor-pointer disabled:cursor-not-allowed"
              >
                Log in
              </button>
            </p>
          </div>
          {isSubmitting && submitError.trim().length === 0 && !userCreated ? (
            <LoadingStateCard
              header="Submitting your Registration"
              body="This will only take a moment"
            />
          ) : !userCreated && submitError.trim().length > 0 ? (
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
          ) : userCreated &&
            submitError.trim().length === 0 &&
            !isSubmitting ? (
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
                  User Account Registered
                </h2>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    Your account was successfully registered.
                  </p>
                  <button
                    className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-primary-foreground hover:bg-(--primary-hover) transition-colors"
                    onClick={() => {
                      setUserCreated(false)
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
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-s font-semibold uppercase tracking-widest text-muted-foreground">
                      User Information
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
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        label="First name"
                        id="userFirstName"
                        placeholder="Jane"
                        value={form.userFirstName}
                        error={
                          touched.userFirstName
                            ? errors.userFirstName
                            : undefined
                        }
                        onBlur={() => handleBlur('userFirstName')}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            userFirstName: value,
                          }))
                        }
                      />
                      <FormField
                        label="Last name"
                        id="userLastName"
                        placeholder="Smith"
                        value={form.userLastName}
                        error={
                          touched.userLastName ? errors.userLastName : undefined
                        }
                        onBlur={() => handleBlur('userLastName')}
                        onChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            userLastName: value,
                          }))
                        }
                      />
                    </div>
                    <FormField
                      label="Email address"
                      id="userEmail"
                      type="email"
                      placeholder="jane@exampleorg.com"
                      value={form.userEmail}
                      error={touched.userEmail ? errors.userEmail : undefined}
                      onBlur={() => handleBlur('userEmail')}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          userEmail: value,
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
                  </div>
                </div>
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
                  disabled={!isFormValid || isSubmitting || !termsAccepted}
                  className="px-8 py-3 rounded-(--radius) bg-primary text-primary-foreground font-semibold text-sm hover:bg-(--primary-hover) transition-colors shadow-md disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Create Account
                </button>
              </form>
            </Card>
          )}
          <p className="text-center text-xs text-muted-foreground mt-6 leading-relaxed px-4">
            By signing up, you agree to the LostNFound Terms of Service and
            Privacy Policy.
          </p>
        </div>
      </main>
      {/* Footer */}
      <Footer />
    </div>
  )
}
