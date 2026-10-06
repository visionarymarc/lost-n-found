import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage/LandingPage'
import OrganizationSignup from './pages/OrganizationSignup/OrganizationSignup'
import ScrollToTop from './components/ScrollToTop'

function App() {
  return (
    <BrowserRouter>
    <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/org-signup" element={<OrganizationSignup />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App