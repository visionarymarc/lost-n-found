import {BrowserRouter, Routes, Route} from "react-router-dom"
import LandingPage from './pages/LandingPage/LandingPage'
import UserSignup from './pages/UserSignup/UserSignup'
import UserLogin from "./pages/UserLogin/UserLogin.tsx"
import LoggedIn from "./pages/LoggedInPage/LoggedIn.tsx"

function App() {
    return(
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/signup" element={<UserSignup />} />
                <Route path="/login" element={<UserLogin />} />
                <Route path="/loggedin" element={<LoggedIn />}/>
            </Routes>
        </BrowserRouter>
    )
}

export default App