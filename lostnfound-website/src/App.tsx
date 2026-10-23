import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage/LandingPage'
import OrganizationSignup from './pages/OrganizationSignup/OrganizationSignup'
import ScrollToTop from './components/ScrollToTop'
import UserSignup from './pages/UserSignup/UserSignup'
import UserLogin from './pages/UserLogin/UserLogin'
import LoggedIn from './pages/LoggedInPage/LoggedIn'
import OrganizationInfo from './pages/OrganizationInfo/OrganizationInfo'
import SubmitReport from './pages/SubmitReport/SubmitReport'

import PreviewGallery from './pages/Preview/PreviewGallery'
import MyPostsPreview from './pages/Preview/MyPostsPreview'
import PostDetailsPreview from './pages/Preview/PostDetailsPreview'
import ExplorePreview from './pages/Preview/ExplorePreview'
import OrganizationsPreview from './pages/Preview/OrganizationsPreview'
import AdminPreview from './pages/Preview/AdminPreview'
import MarketplacePreview from './pages/Preview/MarketplacePreview'
import ProfilePreview from './pages/Preview/ProfilePreview'

function App() {
  return (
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
        <Route path="/preview" element={<PreviewGallery />} />
        <Route path="/preview/my-posts" element={<MyPostsPreview />} />
        <Route path="/preview/post-details" element={<PostDetailsPreview />} />
        <Route path="/preview/explore" element={<ExplorePreview />} />
        <Route path="/preview/organizations" element={<OrganizationsPreview />} />
        <Route path="/preview/admin" element={<AdminPreview />} />
        <Route path="/preview/marketplace" element={<MarketplacePreview />} />
        <Route path="/preview/profile" element={<ProfilePreview />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App