import Logo from "./Logo";
import {useNavigate} from "react-router-dom"
import {useAuth} from "../context/auth.ts";

interface LoginNavBarProps {
  navigationDisabled?: boolean
}

// Navigation bar at the top of the landing page
export default function LoginNavbar({ navigationDisabled = false }: LoginNavBarProps) {
    const navigate = useNavigate()
    const {user} = useAuth();
  return (
    <header className="w-full bg-card border-b border-border sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={() => navigate(user ? '/loggedin' : '/')} className="focus:outline-none cursor-pointer disabled:cursor-not-allowed" disabled={navigationDisabled}>
              <Logo size="sm" />
          </button>
        <nav className="flex items-center gap-2">
          <button className="px-4 py-2 text-sm font-medium text-foreground hover:text-accent transition-colors cursor-pointer disabled:cursor-not-allowed"
            onClick={() => navigate("/login")}
            disabled={navigationDisabled}>
            Log In
          </button>
          <button className="px-5 py-2 text-sm font-semibold rounded-(--radius) bg-primary text-white hover:bg-[#152f70] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  onClick={() => navigate("/signup")}
                  disabled={navigationDisabled}>
            Sign Up
          </button>
        </nav>
      </div>
    </header>
  )
}