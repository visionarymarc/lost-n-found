import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase/config";
import { useNavigate } from "react-router-dom";
import LoginNavbar from "../../components/LoginNavbar.tsx";
import Card from "../../components/Card.tsx";
import FormField from "../../components/FormField.tsx";
import Footer from "../../components/Footer.tsx";
import { validateUserLoginForm, type UserLoginFormData, type UserLoginFormValidationResult } from "../../utils/formValidation.ts";
import LoadingStateCard from "../../components/LoadingStateCard.tsx";
import { FirebaseError } from "firebase/app";

export default function UserLogin() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loginError, setLoginError] = useState("")
  const [loginSuccess, setLoginSuccess] = useState(false)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    userEmail: '', password: ''
  })

  const [errors, setErrors] = useState<
    UserLoginFormValidationResult["errors"]
  >({})

  const [touched, setTouched] = useState<
    Partial<Record<keyof UserLoginFormData, boolean>>
  >({})

  const isFormValid = validateUserLoginForm({
    userEmail: form.userEmail,
    password: form.password
  }).isValid

  function handleBlur(field: keyof UserLoginFormData) {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }))

    const validationResult = validateUserLoginForm({
      userEmail: form.userEmail,
      password: form.password,
    })

    setErrors(prev => ({
      ...prev,
      [field]: validationResult.errors[field]
    }))
  }

  //This gets executed when user atte,pts to log in
  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()

    // Clear previous submission errors.
    setLoginError("")

    // Prevent duplicate submissions.
    if (isSubmitting) return

    // Validate all form fields before contacting Firebase
    const validationResult = validateUserLoginForm({
      userEmail: form.userEmail,
      password: form.password,
    })

    setErrors(validationResult.errors);

    if (!validationResult.isValid) {
      return
    }

    setIsSubmitting(true)

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        form.userEmail,
        form.password
      )
      console.log("Logged in:", userCredential.user)
      setLoginSuccess(true)
      navigate("/loggedin")
      setIsSubmitting(false)
    } catch (error) {
      console.log(error)
      if (error instanceof FirebaseError) {
        if (error.code === 'auth/invalid-credential') {
          setLoginError("Invalid username or password.")
        }
        else {
          setLoginError("An unknown error occurred. Please try again later.")
        }
      }
      else {
        setLoginError("An unknown error occurred. Please try again later.")
      }
      console.error("Login failed:", error)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <LoginNavbar />
      <main className="flex-1 flex items-start justify-center px-4 py-16">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-serif text-primary mb-2">Welcome Back</h1>
            <p className="text-sm text-muted-foreground">
              Don't have an account?{' '}
              <button onClick={() => navigate('/signup')} className="text-primary font-medium hover:underline cursor-pointer">
                Sign up
              </button>
            </p>
          </div>
          {isSubmitting && loginError.trim().length == 0 && !loginSuccess ? (
            <LoadingStateCard header="Logging In" body="This will only take a moment" />
          ) : !loginSuccess && loginError.trim().length > 0 ? (
            <Card className="p-8">
              <div role="status" aria-live="polite" className="min-h-76 flex flex-col items-center justify-center text-center">
                <div className="relative w-14 h-7 mb-6" aria-hidden="true">
                  <span className="text-4xl">❌</span>
                </div>
                <h2 className="text-2xl font-serif text-primary mb-2">
                  Login Failed
                </h2>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                    {loginError}
                  </p>
                  <button className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-white hover:bg-[#152f70] transition-colors"
                    onClick={() => {
                      setLoginError("")
                    }}>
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
                      User Login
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
                  <FormField label="Email address" id="userEmail" type="email" placeholder="jane@university.edu" value={form.userEmail} error={touched.userEmail ? errors.userEmail : undefined} onBlur={() => handleBlur("userEmail")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      userEmail: value
                    }))} />
                  <FormField label="Password" id="password" type="password" placeholder="Your password" value={form.password} error={touched.password ? errors.password : undefined} onBlur={() => handleBlur("password")} onChange={(value) =>
                    setForm(prev => ({
                      ...prev,
                      password: value
                    }))} />
                </div>
                <button
                  disabled={!isFormValid || isSubmitting}
                  className="px-8 py-3 rounded-(--radius) bg-primary text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
                  Log in
                </button>
              </form>
            </Card>
          )}

          <p className="text-center text-xs text-muted-foreground mt-6">
            Are you an organization representative?{' '}
            <button onClick={() => navigate('/org-signup')} className="text-primary font-medium hover:underline cursor-pointer">
              Register your organization
            </button>
          </p>
        </div>
      </main>
      {/* Footer */}
      <Footer />
    </div>
  );
}