import { describe, expect, it } from 'vitest'
import {
  DATASET_METADATA,
  DETAILED_FIELDS,
  METADATA_TABLE_FIELDS,
} from '../datasetMetadata'

const isRenderable = (value) =>
  value === null || value === undefined || ['string', 'number'].includes(typeof value)

describe('dataset provenance formatters', () => {
  it('renders the primary dataset metadata as primitive values', () => {
    const dataset = DATASET_METADATA.cropRecommendation
    const values = METADATA_TABLE_FIELDS.map((field) => (
      field.format ? field.format(dataset) : dataset[field.key]
    ))

    expect(values.every(isRenderable)).toBe(true)
    expect(values[METADATA_TABLE_FIELDS.findIndex((field) => field.key === 'cropList')]).toBe('57 crops')
  })

  it('renders every detailed provenance value without objects', () => {
    for (const dataset of Object.values(DATASET_METADATA)) {
      for (const field of DETAILED_FIELDS) {
        const value = field.format ? field.format(dataset) : dataset[field.key]
        expect(isRenderable(value), `${dataset.id}.${field.key}`).toBe(true)
      }
    }
  })
})
