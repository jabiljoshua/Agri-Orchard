export const ROLES = Object.freeze({
  ADMIN: 'Admin',
  FARMER: 'Farmer',
})

export const ADMIN_ONLY_PATHS = Object.freeze([
  '/pipeline',
  '/transparency',
  '/research-transparency',
  '/users',
])

export function isAdmin(user) {
  return user?.role === ROLES.ADMIN
}

export function hasRole(user, allowedRoles) {
  if (!allowedRoles?.length) return true
  return allowedRoles.includes(user?.role)
}

export function canAccessPath(pathname, user) {
  const denied = ADMIN_ONLY_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  )
  return !denied || isAdmin(user)
}

const NAV_SECTIONS = [
  {
    id: 'workspace',
    items: [
      { to: '/', key: 'nav.dashboard', icon: '📊' },
      { to: '/farm-profile', key: 'nav.farmProfile', icon: '🌾' },
      { to: '/recommendations', key: 'nav.recommendations', icon: '🌟' },
      { to: '/analytics', key: 'nav.analytics', icon: '📈' },
      { to: '/disease-risk', key: 'nav.diseaseRisk', icon: '🛡️' },
    ],
  },
  {
    id: 'administration',
    labelKey: 'nav.researchAdmin',
    adminOnly: true,
    items: [
      { to: '/pipeline', key: 'nav.pipeline', icon: '🤖' },
      { to: '/transparency', key: 'nav.transparency', icon: '🔬' },
      { to: '/users', key: 'nav.users', icon: '👥' },
    ],
  },
  {
    id: 'account',
    labelKey: 'nav.account',
    items: [
      { to: '/settings', key: 'nav.settings', icon: '⚙️' },
      { to: '/profile', key: 'nav.profile', icon: '👤' },
    ],
  },
]

export function getNavigationForRole(user) {
  const admin = isAdmin(user)
  const sections = NAV_SECTIONS
    .filter((section) => !section.adminOnly || admin)
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.adminOnly || admin),
    }))

  if (!admin) {
    return [
      {
        id: 'farmer',
        items: sections.flatMap((section) => section.items),
      },
    ]
  }

  return sections
}
