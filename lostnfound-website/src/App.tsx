import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage/LandingPage'
import OrganizationSignup from './pages/OrganizationSignup/OrganizationSignup'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/org-signup" element={<OrganizationSignup />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App