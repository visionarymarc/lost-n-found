import { useState, type FormEvent } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase/config";
import { useNavigate } from "react-router-dom";
import LoginNavbar from "../../components/LoginNavbar.tsx";
import Card from "../../components/Card.tsx";
import FormField from "../../components/FormField.tsx";
import Footer from "../../components/Footer.tsx";

export default function UserLogin() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email || !password) { setError('Please enter your email and password.'); return }
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      console.log("Logged in:", userCredential.user)
      navigate("/loggedin")
    } catch (error) {
      console.error("Login failed:", error)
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

          <Card className="p-8">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <FormField label="Email address" id="email" type="email" placeholder="jane@university.edu" value={email} onChange={setEmail} />
              <FormField label="Password" id="pw" type="password" placeholder="Your password" value={password} onChange={setPassword} />

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-(--radius-sm) px-3 py-2">
                  {error}
                </p>
              )}

              <button className="px-8 py-3 rounded-(--radius) bg-primary text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md disabled:opacity-50 cursor-pointer">
                Log in
              </button>
            </form>
          </Card>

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