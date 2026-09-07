import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'
import Dashboard from './pages/Dashboard'
import FarmProfile from './pages/FarmProfile'
import CropRecommendations from './pages/CropRecommendations'
import Analytics from './pages/Analytics'
import DiseaseRisk from './pages/DiseaseRisk'
import Settings from './pages/Settings'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Users from './pages/Users'
import { listFarmProfiles, getDashboardState } from './services/api'

function AppShell() {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  const [farms, setFarms] = useState([])
  const [selectedFarmId, setSelectedFarmId] = useState(null)

  const loadFarms = useCallback(async () => {
    if (!isAuthenticated) {
      setFarms([])
      setSelectedFarmId(null)
      localStorage.removeItem('agri_farms')
      localStorage.removeItem('agri_selected_farm')
      return
    }
    try {
      const res = await listFarmProfiles()
      const list = res.profiles || []
      setFarms(list)
      localStorage.setItem('agri_farms', JSON.stringify(list))
      let saved = localStorage.getItem('agri_selected_farm')
      if (!saved) {
        try {
          const state = await getDashboardState()
          const serverFarm = state.preferences?.selected_farm_id
          if (serverFarm && list.some((f) => f.farm_id === serverFarm)) saved = serverFarm
        } catch {
          /* ignore server restore failures */
        }
      }
      const match = saved ? list.find((f) => f.farm_id === saved) : null
      if (list.length > 0) {
        setSelectedFarmId(match ? saved : list[0].farm_id)
      } else {
        setSelectedFarmId(null)
      }
    } catch {
      const cached = localStorage.getItem('agri_farms')
      if (cached) {
        try {
          const list = JSON.parse(cached)
          setFarms(list)
          if (list.length > 0 && !selectedFarmId) setSelectedFarmId(list[0].farm_id)
        } catch {
          /* ignore corrupt cache */
        }
      }
    }
  }, [isAuthenticated, selectedFarmId])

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
        <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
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
      <Sidebar />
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
        />
        <main className="flex-1 p-6 overflow-y-auto">
          <Routes>
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute adminOnly><Users /></ProtectedRoute>} />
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
                <Dashboard
                  farmId={selectedFarmId}
                  isAuthenticated={isAuthenticated}
                  onFarmUpdate={loadFarms}
                />
              }
            />
            <Route path="/recommendations" element={<CropRecommendations farmId={selectedFarmId} />} />
            <Route path="/analytics" element={<Analytics farmId={selectedFarmId} />} />
            <Route path="/disease-risk" element={<DiseaseRisk farmId={selectedFarmId} />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  )
}
