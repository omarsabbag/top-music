import { parseRoute, routeToHash, type Route } from './router'

export const router = $state<{ route: Route }>({ route: parseRoute(location.hash) })

window.addEventListener('hashchange', () => {
  router.route = parseRoute(location.hash)
})

export function navigate(route: Route, replace = false): void {
  const hash = routeToHash(route)
  if (replace) history.replaceState(null, '', hash)
  else history.pushState(null, '', hash)
  router.route = route
}
