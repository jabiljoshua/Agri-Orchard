import api from './api'

export async function createFarm(data) {
  const { data: res } = await api.post('/farms', data)
  return res
}

export async function getMyFarms() {
  const { data: res } = await api.get('/farms')
  return res
}

export async function getFarmById(farmId) {
  const { data: res } = await api.get(`/farms/${farmId}`)
  return res
}

export async function updateFarm(farmId, data) {
  const { data: res } = await api.put(`/farms/${farmId}`, data)
  return res
}

export async function deleteFarm(farmId) {
  const { data: res } = await api.delete(`/farms/${farmId}`)
  return res
}

export async function activateFarm(farmId) {
  const { data: res } = await api.post(`/farms/${farmId}/activate`)
  return res
}

export async function getDashboardState() {
  const { data: res } = await api.get('/dashboard')
  return res
}