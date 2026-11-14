import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Breadcrumbs from './components/layout/Breadcrumbs'
import ProtectedRoute from './components/ProtectedRoute'
import LoadingSpinner from './components/common/LoadingSpinner'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LanguageProvider, useLanguage } from './context/LanguageContext'
import { getRouteMeta, getDocumentTitle } from './config/pageMeta'
import Dashboard from './pages/Dashboard'
import FarmProfile from './pages/FarmProfile'
import CropRecommendations from './pages/CropRecommendations'
import Analytics from './pages/Analytics'
import DiseaseRisk from './pages/DiseaseRisk'
import ResearchTransparency from './pages/ResearchTransparency'
import PipelinePage from './pages/PipelinePage'
import Settings from './pages/Settings'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Users from './pages/Users'
import { getMyFarms, getDashboardState } from './services/farmApi'

function AppShell() {
  const { isAuthenticated, loading } = useAuth()
  const { t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [farms, setFarms] = useState([])
  const [selectedFarmId, setSelectedFarmId] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const accessDenied = Boolean(location.state?.accessDenied)

  // Per-page document title
  useEffect(() => {
    const meta = getRouteMeta(location.pathname)
    document.title = getDocumentTitle(meta ? t(meta.titleKey) : t('nav.dashboard'))
  }, [location.pathname, t])

  // Close the mobile sidebar when the route changes or Escape is pressed
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!accessDenied) return undefined
    const timer = setTimeout(() => {
      navigate(location.pathname, { replace: true, state: null })
    }, 6000)
    return () => clearTimeout(timer)
  }, [accessDenied, location.pathname, navigate])

  const loadFarms = useCallback(async () => {
    if (!isAuthenticated) {
      setFarms([])
      setSelectedFarmId(null)
      localStorage.removeItem('agri_farms')
      localStorage.removeItem('agri_selected_farm')
      return
    }
    try {
      const res = await getMyFarms()
      const list = res.farms || res.data || res || []
      setFarms(list)
      localStorage.setItem('agri_farms', JSON.stringify(list))

      // Find active farm from server response
      const activeFarm = list.find(f => f.is_active === true)
      let saved = localStorage.getItem('agri_selected_farm')

      // If no saved preference, try to get from server dashboard state
      if (!saved) {
        try {
          const state = await getDashboardState()
          const serverFarm = state.preferences?.selected_farm_id
          if (serverFarm && list.some((f) => f.farm_id === serverFarm)) saved = serverFarm
        } catch {
          /* ignore server restore failures */
        }
      }

      // Priority: active farm from server > current selection > saved preference > first farm
      const match = saved ? list.find((f) => f.farm_id === saved) : null
      setSelectedFarmId((current) => {
        if (activeFarm) return activeFarm.farm_id
        if (current && list.some((f) => f.farm_id === current)) return current
        if (match) return saved
        return list[0]?.farm_id || null
      })
    } catch {
      const cached = localStorage.getItem('agri_farms')
      if (cached) {
        try {
          const list = JSON.parse(cached)
          setFarms(list)
          setSelectedFarmId((current) => current || list[0]?.farm_id || null)
        } catch {
          /* ignore corrupt cache */
        }
      }
    }
  }, [isAuthenticated])

  useEffect(() => {
    loadFarms()
  }, [loadFarms])

  useEffect(() => {
    if (selectedFarmId) {
      localStorage.setItem('agri_selected_farm', selectedFarmId)
    }
  }, [selectedFarmId])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="md" />
      </div>
    )
  }

  const isAuthRoute = location.pathname === '/login' || location.pathname === '/register'

  if (isAuthRoute) {
    return (
      <div className="auth-bg min-h-screen flex items-center justify-center p-4">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  const activeFarm = farms.find((f) => f.farm_id === selectedFarmId) || null

  return (
    <div className="flex min-h-screen relative">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:bg-green-700 focus:text-white focus:rounded-lg focus:text-sm focus:font-bold focus:shadow-lg"
      >
        {t('skipToContent')}
      </a>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          farmName={activeFarm?.farmer_name || null}
          location={
            activeFarm?.location
              ? `${activeFarm.location.district || ''}, ${activeFarm.location.state || ''}`
              : null
          }
          farmList={isAuthenticated ? farms : []}
          selectedFarmId={selectedFarmId}
          onFarmChange={setSelectedFarmId}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />
        <main id="main-content" className="flex-1 p-4 sm:p-5 lg:p-6 overflow-y-auto">
          <Breadcrumbs />
          {accessDenied && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
            >
              <span aria-hidden="true" className="mt-0.5">!</span>
              <p>{t('accessDenied')}</p>
            </div>
          )}
          <Routes>
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
            <Route
              path="/farm-profile"
              element={
                <ProtectedRoute>
                  <FarmProfile farmId={selectedFarmId} onFarmUpdate={loadFarms} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard
                    farmId={selectedFarmId}
                    isAuthenticated={isAuthenticated}
                    onFarmUpdate={loadFarms}
                  />
                </ProtectedRoute>
              }
            />
            <Route path="/recommendations" element={<ProtectedRoute><CropRecommendations farmId={selectedFarmId} /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics farmId={selectedFarmId} /></ProtectedRoute>} />
            <Route path="/disease-risk" element={<ProtectedRoute><DiseaseRisk farmId={selectedFarmId} /></ProtectedRoute>} />
            <Route path="/pipeline" element={<ProtectedRoute><PipelinePage farmId={selectedFarmId} /></ProtectedRoute>} />
            <Route path="/transparency" element={<ProtectedRoute><ResearchTransparency /></ProtectedRoute>} />
            <Route path="/research-transparency" element={<ProtectedRoute><Navigate to="/transparency" replace /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <LanguageProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </MotionConfig>
  )
}
