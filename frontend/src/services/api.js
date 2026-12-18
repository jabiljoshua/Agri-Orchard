import axios from 'axios'

const TOKEN_KEY = 'agri_token'

const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').trim()
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '') || '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('agri_user')
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    const message = error.response?.data?.detail || error.message || 'Network error'
    if (import.meta.env.DEV) console.error('API Error:', message)
    const wrapped = new Error(message)
    wrapped.status = error.response?.status
    wrapped.isNetworkError = !error.response
    return Promise.reject(wrapped)
  }
)

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
    api.defaults.headers.common.Authorization = `Bearer ${token}`
  } else {
    localStorage.removeItem(TOKEN_KEY)
    delete api.defaults.headers.common.Authorization
  }
}

export async function register(data) {
  const { data: res } = await api.post('/auth/register', data)
  return res
}

export async function login(data) {
  const { data: res } = await api.post('/auth/login', data)
  return res
}

export async function getMe() {
  const { data: res } = await api.get('/auth/me')
  return res
}

export async function updatePreferences(data) {
  const { data: res } = await api.put('/auth/preferences', data)
  return res
}

export async function listUsers() {
  const { data: res } = await api.get('/users')
  return res
}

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

export async function getForecastActions(payload) {
  const { data: res } = await api.post('/forecast/actions', payload)
  return res
}

export async function getAnalytics(farmId) {
  const { data: res } = await api.get(`/analytics/${farmId}`)
  return res
}

export async function getDashboardState() {
  const { data: res } = await api.get('/dashboard')
  return res
}

export async function updateDashboardPreferences(data) {
  const { data: res } = await api.put('/dashboard/preferences', data)
  return res
}

export async function updateDashboardLayout(widgets) {
  const { data: res } = await api.put('/dashboard/layout', { widgets })
  return res
}

export async function saveDashboardSnapshot(snapshot) {
  const { data: res } = await api.put('/dashboard/snapshot', { snapshot })
  return res
}

export async function resetDashboard() {
  const { data: res } = await api.delete('/dashboard')
  return res
}

export async function fetchSoilPh({ state, district, village, block } = {}) {
  const { data: res } = await api.get('/soil/ph', { params: { state, district, village, block } })
  return res
}

export async function fetchVillages(state, district) {
  const { data: res } = await api.get('/soil/villages', { params: { state, district } })
  return res
}

export async function fetchPhSummary() {
  const { data: res } = await api.get('/farm-profiles/ph-summary')
  return res
}

export default api
