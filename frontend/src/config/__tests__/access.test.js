import { describe, expect, it } from 'vitest'
import {
  ROLES,
  canAccessPath,
  getNavigationForRole,
  isAdmin,
} from '../access'

const farmer = { role: ROLES.FARMER }
const admin = { role: ROLES.ADMIN }

describe('role access configuration', () => {
  it('gives farmers exactly the seven operational navigation items', () => {
    const groups = getNavigationForRole(farmer)
    const items = groups.flatMap((group) => group.items)

    expect(groups).toHaveLength(1)
    expect(items.map((item) => item.to)).toEqual([
      '/',
      '/farm-profile',
      '/recommendations',
      '/analytics',
      '/disease-risk',
      '/settings',
      '/profile',
    ])
  })

  it('adds the research and administration section for admins', () => {
    const paths = getNavigationForRole(admin)
      .flatMap((group) => group.items)
      .map((item) => item.to)

    expect(paths).toContain('/pipeline')
    expect(paths).toContain('/transparency')
    expect(paths).toContain('/users')
  })

  it('blocks admin-only paths for farmers and permits them for admins', () => {
    for (const path of ['/pipeline', '/transparency', '/research-transparency', '/users']) {
      expect(canAccessPath(path, farmer)).toBe(false)
      expect(canAccessPath(path, admin)).toBe(true)
    }

    expect(canAccessPath('/transparency/nested', farmer)).toBe(false)
    expect(canAccessPath('/analytics', farmer)).toBe(true)
  })

  it('recognizes only the Admin role as administrative', () => {
    expect(isAdmin(admin)).toBe(true)
    expect(isAdmin(farmer)).toBe(false)
    expect(isAdmin(null)).toBe(false)
  })
})
