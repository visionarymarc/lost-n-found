import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage/LandingPage'
import OrganizationSignup from './pages/OrganizationSignup/OrganizationSignup'
import ScrollToTop from './components/ScrollToTop'
import UserSignup from './pages/UserSignup/UserSignup'
import UserLogin from './pages/UserLogin/UserLogin'
import LoggedIn from './pages/LoggedInPage/LoggedIn'
import OrganizationInfo from './pages/OrganizationInfo/OrganizationInfo'
import { useAuth } from "./context/auth";
import {DirectMessageSidebar} from "./components/DirectMessageSideBar.tsx";

import SubmitReport from './pages/SubmitReport/SubmitReport'

function App() {
    const {user, loading} = useAuth()
  return (
      <>
          <BrowserRouter>
              <ScrollToTop />
              <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/org-signup" element={<OrganizationSignup />} />
                  <Route path="/signup" element={<UserSignup />} />
                  <Route path="/login" element={<UserLogin />} />
                  <Route path="/loggedin" element={<LoggedIn />} />
                  <Route path="/info" element={<OrganizationInfo />} />
                  <Route path="/report/new" element={<SubmitReport />} />
              </Routes>
          </BrowserRouter>
          {!loading && user && <DirectMessageSidebar />}
      </>

  )
}

export default App