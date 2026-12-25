import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { initLinkClickTracking, trackTimeOnPage, reportUtmSearchTerm } from './utils/analytics'
import { AuthProvider } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import About from './pages/About'
import Give from './pages/Give'
import Member from './pages/Member'
import Branches from './pages/Branches'
import Devotional from './pages/Devotional'
import Visit from './pages/Visit'
import AppDownload from './pages/AppDownload'
import NotFound from './pages/NotFound'
import Footer from './components/Footer'
import FloatingDownloadButton from './components/FloatingDownloadButton'
import AdminLogin from './admin/AdminLogin'
import AdminLayout from './admin/AdminLayout'
import AdminDashboard from './admin/AdminDashboard'
import AdminDevotionals from './admin/AdminDevotionals'
import AdminBranches from './admin/AdminBranches'
import AdminMembers from './admin/AdminMembers'
import AdminDonations from './admin/AdminDonations'
import AdminGiving from './admin/AdminGiving'
import AdminApplications from './admin/AdminApplications'
import AdminVisits from './admin/AdminVisits'
import AdminVisit from './admin/AdminVisit'
import AdminSite from './admin/AdminSite'
import AdminSubscriptions from './admin/AdminSubscriptions'
import AdminDownload from './admin/AdminDownload'
import AdminHome from './admin/AdminHome'
import AdminAbout from './admin/AdminAbout'
import AdminAnalytics from './admin/AdminAnalytics'
import ProtectedRoute from './components/ProtectedRoute'

// Tracks time spent on each public page and sends it to the analytics API
const AnalyticsTracker = () => {
  const location = useLocation()

  useEffect(() => {
    initLinkClickTracking()
    reportUtmSearchTerm()
  }, [])

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return undefined
    const start = Date.now()
    const page = location.pathname
    return () => {
      const duration = Math.round((Date.now() - start) / 1000)
      if (duration > 0) {
        trackTimeOnPage(page, duration)
      }
    }
  }, [location.pathname])

  return null
}

// Scrolls to top on route changes, but restores the saved position on page reload.
// Handles both window scrolling (public pages) and inner scroll containers (admin <main>).
const ScrollManager = () => {
  const location = useLocation()
  const isFirstRender = useRef(true)

  const getMainScroller = () => document.querySelector('main.overflow-y-auto')

  const scrollAllToTop = () => {
    window.scrollTo(0, 0)
    const main = getMainScroller()
    if (main) main.scrollTop = 0
  }

  // Persist scroll positions (window + inner scrollers) so a reload can restore them
  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem('scrollPos', JSON.stringify({
          win: window.scrollY,
          main: getMainScroller()?.scrollTop || 0
        }))
      } catch {
        // sessionStorage unavailable
      }
    }
    // capture=true so scrolls inside nested containers are also recorded
    window.addEventListener('scroll', save, { passive: true, capture: true })
    return () => window.removeEventListener('scroll', save, { capture: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      // On reload, restore where the user was (retry as content loads/layout settles)
      const navType = performance.getEntriesByType?.('navigation')?.[0]?.type
      if (navType === 'reload') {
        try {
          const parsed = JSON.parse(sessionStorage.getItem('scrollPos') || 'null')
          const saved = typeof parsed === 'number' ? { win: parsed, main: 0 } : parsed
          if (saved && (saved.win > 0 || saved.main > 0)) {
            let attempts = 30
            const restore = () => {
              const main = getMainScroller()
              const winDone = window.scrollY >= saved.win - 2
              const mainDone = !main || main.scrollTop >= saved.main - 2
              if ((!winDone || !mainDone) && attempts-- > 0) {
                window.scrollTo(0, saved.win)
                if (main) main.scrollTop = saved.main
                requestAnimationFrame(restore)
              }
            }
            requestAnimationFrame(restore)
          }
        } catch {
          // sessionStorage unavailable or malformed data
        }
      }
      return
    }
    // Subsequent navigations start at the top
    scrollAllToTop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  return null
}

function App() {
  return (
    <Router>
      <AnalyticsTracker />
      <ScrollManager />
      <DataProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <Home />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/about" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <About />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/give" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <Give />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/member" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <Member />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/branches" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <Branches />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/devotional" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <Devotional />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/visit" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <Visit />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            <Route path="/download" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <AppDownload />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
            
            {/* Admin Routes - Separate from public routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/*" element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }>
              <Route index element={<AdminDashboard />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="devotionals" element={<AdminDevotionals />} />
              <Route path="branches" element={<AdminBranches />} />
              <Route path="members" element={<AdminMembers />} />
              <Route path="donations" element={<AdminDonations />} />
              <Route path="giving" element={<AdminGiving />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="visits" element={<AdminVisits />} />
              <Route path="visit-page" element={<AdminVisit />} />
              <Route path="site" element={<AdminSite />} />
              <Route path="subscriptions" element={<AdminSubscriptions />} />
              <Route path="download" element={<AdminDownload />} />
              <Route path="home" element={<AdminHome />} />
              <Route path="about" element={<AdminAbout />} />
            </Route>

            {/* Catch-all for unknown URLs */}
            <Route path="*" element={
              <div className="min-h-screen bg-gradient-heaven">
                <Navbar />
                <NotFound />
                <Footer />
                <FloatingDownloadButton />
              </div>
            } />
          </Routes>
        </AuthProvider>
      </DataProvider>
    </Router>
  )
}

export default App
