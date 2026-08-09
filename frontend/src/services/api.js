import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.message || 'Network error'
    console.error('API Error:', message)
    return Promise.reject(new Error(message))
  }
)

export async function createFarmProfile(data) {
  const { data: res } = await api.post('/farm-profile', data)
  return res
}

export async function getFarmProfile(id) {
  const { data: res } = await api.get(`/farm-profile/${id}`)
  return res
}

export async function updateFarmProfile(id, data) {
  const { data: res } = await api.put(`/farm-profile/${id}`, data)
  return res
}

export async function listFarmProfiles() {
  const { data: res } = await api.get('/farm-profiles')
  return res
}

export async function deleteFarmProfile(id) {
  const { data: res } = await api.delete(`/farm-profile/${id}`)
  return res
}

export async function getRecommendations(farmId, season) {
  const payload = season ? { farm_id: farmId, season } : { farm_id: farmId }
  const { data: res } = await api.post('/recommendations', payload)
  return res
}

export async function getRecommendationsInline(farmData, season) {
  const payload = season ? { farm: farmData, season } : { farm: farmData }
  const { data: res } = await api.post('/recommendations/inline', payload)
  return res
}

export async function getAnalytics(farmId) {
  const { data: res } = await api.get(`/analytics/${farmId}`)
  return res
}

export default api
