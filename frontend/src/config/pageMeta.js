// Route metadata used for document titles and breadcrumbs.
// `exact` routes match only the literal path; others match by prefix.
export const ROUTE_META = [
  { path: '/', exact: true, titleKey: 'nav.dashboard' },
  { path: '/farm-profile', titleKey: 'nav.farmProfile' },
  { path: '/recommendations', titleKey: 'nav.recommendations' },
  { path: '/analytics', titleKey: 'nav.analytics' },
  { path: '/disease-risk', titleKey: 'nav.diseaseRisk' },
  { path: '/pipeline', titleKey: 'nav.pipeline' },
  { path: '/transparency', titleKey: 'nav.transparency' },
  { path: '/research-transparency', titleKey: 'nav.transparency' },
  { path: '/settings', titleKey: 'settings.title' },
  { path: '/profile', titleKey: 'profile.title' },
  { path: '/users', titleKey: 'users.title' },
  { path: '/login', titleKey: 'login.pageTitle' },
  { path: '/register', titleKey: 'register.pageTitle' },
]

export function getRouteMeta(pathname) {
  const match = ROUTE_META.find((r) => (r.exact ? pathname === r.path : pathname.startsWith(r.path)))
  return match || ROUTE_META.find((r) => r.path === '/') || null
}

export function getDocumentTitle(label) {
  return `${label} · AgriOrchard AI`
}
