import {BrowserRouter, Routes, Route} from "react-router-dom"
import LandingPage from './pages/LandingPage/LandingPage'
import UserSignup from './pages/UserSignup/UserSignup'

function App() {
    return(
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/signup" element={<UserSignup />} />
            </Routes>
        </BrowserRouter>
    )
}

export default App