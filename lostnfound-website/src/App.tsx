import { lazy, Suspense, type ReactNode } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from 'react-router-dom'
import { useAuth } from './context/auth'
import ScrollToTop from './components/ScrollToTop'
import AppHeader from './components/AppHeader'
import FeedbackState from './components/FeedbackState'
import MarketplaceRouteGuard from './components/MarketplaceRouteGuard'

const LandingPage = lazy(() => import('./pages/LandingPage/LandingPage'))
const UserLogin = lazy(() => import('./pages/UserLogin/UserLogin'))
const UserSignup = lazy(() => import('./pages/UserSignup/UserSignup'))
const OrganizationSignup = lazy(
  () => import('./pages/OrganizationSignup/OrganizationSignup'),
)
const Home = lazy(() => import('./pages/LoggedInPage/LoggedIn'))
const Profile = lazy(() => import('./pages/Profile/Profile'))
const Account = lazy(() => import('./pages/Account/Account'))
const Messages = lazy(() => import('./pages/Messages/Messages'))
const Community = lazy(
  () => import('./pages/OrganizationInfo/OrganizationInfo'),
)
const SubmitReport = lazy(() => import('./pages/SubmitReport/SubmitReport'))
const ItemDetail = lazy(() => import('./pages/ItemDetail/ItemDetail'))
const Help = lazy(() => import('./pages/Help/Help'))
const Notifications = lazy(() => import('./pages/Notifications/Notifications'))
const Search = lazy(() => import('./pages/Search/Search'))
const SavedPosts = lazy(() => import('./pages/SavedPosts/SavedPosts'))
const OrganizationAdminRoute = lazy(() => import('./services/OrganizationAdminRoute.tsx'))
const ModerationLanding = lazy(() => import ('./pages/ModerationLanding/ModerationLanding'))
const Marketplace = lazy(() => import('./pages/Marketplace/Marketplace'))
const MarketplaceDetail = lazy(() => import('./pages/Marketplace/MarketplaceDetail'))
const TransferFoundPost = lazy(() => import('./pages/Marketplace/TransferFoundPost'))

function Loading() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status">
      <div className="text-center">
        <span className="loading-spinner" />
        <p className="mt-4 text-sm text-muted-foreground">
          Getting things ready…
        </p>
      </div>
    </div>
  )
}
function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={{
          returnTo: location.pathname + location.search + location.hash,
        }}
      />
    )
  return children
}
export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<UserLogin />} />
          <Route path="/signup" element={<UserSignup />} />
          <Route path="/org-signup" element={<OrganizationSignup />} />
          <Route
            path="/loggedin"
            element={
              <Protected>
                <Home />
              </Protected>
            }
          />
          <Route
            path="/profile"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />
          <Route
            path="/messages"
            element={
              <Protected>
                <Messages />
              </Protected>
            }
          />
          <Route
            path="/messages/:conversationId"
            element={
              <Protected>
                <Messages />
              </Protected>
            }
          />
          <Route path="/marketplace" element={<Protected><MarketplaceRouteGuard><Marketplace /></MarketplaceRouteGuard></Protected>} />
          <Route path="/marketplace/new/:organizationId/:postId" element={<Protected><MarketplaceRouteGuard><TransferFoundPost /></MarketplaceRouteGuard></Protected>} />
          <Route path="/marketplace/:organizationId/:listingId" element={<Protected><MarketplaceRouteGuard><MarketplaceDetail /></MarketplaceRouteGuard></Protected>} />
          <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
          <Route path="/account" element={<Protected><Account /></Protected>} />
          <Route path="/search" element={<Protected><Search /></Protected>} />
          <Route path="/saved-posts" element={<Protected><SavedPosts /></Protected>} />
          <Route path="/chats" element={<Navigate to="/messages" replace />} />
          <Route
            path="/info"
            element={
              <Protected>
                <Community />
              </Protected>
            }
          />
          <Route
            path="/organization-management/:organizationId"
            element={
              <Protected>
                <OrganizationAdminRoute />
              </Protected>
            }
          />
          <Route
            path="/report/new"
            element={
              <Protected>
                <SubmitReport />
              </Protected>
            }
          />
          <Route
            path="/items/:organizationId/:postId"
            element={
              <Protected>
                <ItemDetail />
              </Protected>
            }
          />
          <Route
                path="/organizations/:organizationId/manage"
                element={<Protected> <OrganizationAdminRoute /> </Protected>}
            />
          <Route path="organizations/:organizationId/moderate"
                 element={<Protected> <ModerationLanding/> </Protected>}
          />
          <Route path="/help" element={<Help />} />
          <Route
            path="*"
            element={
              <>
                <AppHeader />
                <main className="mx-auto max-w-2xl px-5 py-20">
                  <FeedbackState
                    title="A little lost? Let's get you home."
                    description="We couldn't find this page. Your next happy reunion might be just around the corner."
                    icon="compass"
                  >
                    <Link to="/" className="button-primary">
                      Back to home
                    </Link>
                  </FeedbackState>
                </main>
              </>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
