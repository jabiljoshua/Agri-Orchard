import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import BackgroundLayer from './components/BackgroundLayer'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import FarmProfile from './pages/FarmProfile'
import CropRecommendations from './pages/CropRecommendations'
import Analytics from './pages/Analytics'
import DiseaseRisk from './pages/DiseaseRisk'
import Settings from './pages/Settings'
import { listFarmProfiles } from './services/api'

export default function App() {
  const [farms, setFarms] = useState([])
  const [selectedFarmId, setSelectedFarmId] = useState(null)

  const loadFarms = async () => {
    try {
      const res = await listFarmProfiles()
      const list = res.profiles || []
      setFarms(list)
      localStorage.setItem('agri_farms', JSON.stringify(list))
      if (list.length > 0 && !selectedFarmId) {
        const saved = localStorage.getItem('agri_selected_farm')
        const match = saved ? list.find((f) => f.farm_id === saved) : null
        setSelectedFarmId(match ? saved : list[0].farm_id)
      }
    } catch {
      const cached = localStorage.getItem('agri_farms')
      if (cached) {
        const list = JSON.parse(cached)
        setFarms(list)
        if (list.length > 0 && !selectedFarmId) {
          setSelectedFarmId(list[0].farm_id)
        }
      }
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem('agri_selected_farm')
    if (saved) setSelectedFarmId(saved)
    const cached = localStorage.getItem('agri_farms')
    if (cached) setFarms(JSON.parse(cached))
    loadFarms()
  }, [])

  useEffect(() => {
    if (selectedFarmId) {
      localStorage.setItem('agri_selected_farm', selectedFarmId)
    }
  }, [selectedFarmId])

  const handleFarmChange = (farmId) => {
    setSelectedFarmId(farmId)
  }

  const activeFarm = farms.find((f) => f.farm_id === selectedFarmId) || null

  return (
    <BrowserRouter>
      <div className="flex min-h-screen relative">
        <BackgroundLayer />
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Header
            farmName={activeFarm?.farmer_name || null}
            location={
              activeFarm?.location
                ? `${activeFarm.location.district || ''}, ${activeFarm.location.state || ''}`
                : null
            }
            farmList={farms}
            selectedFarmId={selectedFarmId}
            onFarmChange={handleFarmChange}
          />
          <main className="flex-1 p-6 overflow-y-auto">
            <Routes>
              <Route path="/" element={<Dashboard farmId={selectedFarmId} onFarmUpdate={loadFarms} />} />
              <Route path="/farm-profile" element={<FarmProfile farmId={selectedFarmId} onFarmUpdate={loadFarms} />} />
              <Route path="/recommendations" element={<CropRecommendations farmId={selectedFarmId} />} />
              <Route path="/analytics" element={<Analytics farmId={selectedFarmId} />} />
              <Route path="/disease-risk" element={<DiseaseRisk farmId={selectedFarmId} />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}
