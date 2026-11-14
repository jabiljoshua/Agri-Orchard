import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../api'
import {
  fetchModelMetrics,
  fetchPipelineExecution,
  fetchRelatedWork,
} from '../transparencyService'

vi.mock('../api', () => ({
  default: { get: vi.fn() },
}))

describe('fetchPipelineExecution', () => {
  beforeEach(() => {
    api.get.mockReset()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('returns server data and sends the selected farm as a query parameter', async () => {
    api.get.mockResolvedValue({
      data: { farm_id: 'FARM-42', is_demo: false, data_provenance: 'simulated' },
    })

    const result = await fetchPipelineExecution('FARM-42')

    expect(api.get).toHaveBeenCalledWith('/transparency/pipeline-execution', {
      params: { farm_id: 'FARM-42' },
    })
    expect(result.farm_id).toBe('FARM-42')
    expect(result.is_demo).toBe(false)
  })

  it('labels server-error and network fallback data as simulated demo data', async () => {
    const serverError = new Error('Server unavailable')
    serverError.status = 503
    api.get.mockRejectedValue(serverError)

    const result = await fetchPipelineExecution('FARM-42')

    expect(result.is_demo).toBe(true)
    expect(result.data_provenance).toBe('simulated')
    expect(result.farm_id).toBe('FARM-42')
    expect(result.fallback_reason).toBe('Server unavailable')
  })

  it('uses the demo farm label when no farm is selected', async () => {
    api.get.mockRejectedValue(new Error('Network down'))

    const result = await fetchPipelineExecution()

    expect(result.is_demo).toBe(true)
    expect(result.farm_id).toBe('demo-farm-001')
  })

  it('rethrows client errors instead of masking them with fallback data', async () => {
    const forbidden = new Error('Not your farm')
    forbidden.status = 403
    api.get.mockRejectedValue(forbidden)

    await expect(fetchPipelineExecution('FARM-42')).rejects.toBe(forbidden)
    expect(api.get).toHaveBeenCalledTimes(1)
  })
})

describe('admin-only transparency endpoints', () => {
  beforeEach(() => {
    api.get.mockReset()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('rethrows forbidden responses instead of falling back to simulated data', async () => {
    const forbidden = new Error('Admin access required')
    forbidden.status = 403
    api.get.mockRejectedValue(forbidden)

    await expect(fetchModelMetrics()).rejects.toBe(forbidden)
  })
})

describe('fetchRelatedWork', () => {
  it('returns the static positioning data without calling an unimplemented endpoint', async () => {
    api.get.mockReset()

    const result = await fetchRelatedWork()

    expect(result).toBeTruthy()
    expect(api.get).not.toHaveBeenCalled()
  })
})
