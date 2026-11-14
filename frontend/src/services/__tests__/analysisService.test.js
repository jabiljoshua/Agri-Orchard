import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../api'
import { getRecommendations } from '../analysisService'

vi.mock('../api', () => ({
  default: { post: vi.fn() },
}))

describe('getRecommendations', () => {
  beforeEach(() => {
    api.post.mockReset()
    api.post.mockResolvedValue({ data: { recommendations: [] } })
  })

  it('converts numeric strings and drops invalid or empty values', async () => {
    await getRecommendations({
      lat: '11.0168',
      lon: 'not-a-number',
      soilPh: '',
      moisture: '42.5',
      temperature: null,
      polygonArea: '250.75',
    })

    const payload = api.post.mock.calls[0][1]
    expect(payload.location.lat).toBe(11.0168)
    expect(payload.location.lon).toBeNull()
    expect(payload.land.soil_ph).toBeNull()
    expect(payload.land.moisture).toBe(42.5)
    expect(payload.climate.temperature).toBeNull()
    expect(payload.geometry.area_m2).toBe(250.75)
    expect(JSON.stringify(payload)).not.toContain('NaN')
  })
})
