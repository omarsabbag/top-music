import { tick } from 'svelte'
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

/**
 * Navigates with a sideways slide, like pushing a screen on iOS: 'forward' brings the new screen in
 * from the right, 'back' returns to the previous one from the left. Uses the View Transitions API
 * (iOS 18+); where it is missing, or the user asked for less motion, it just navigates.
 */
export function navigateSlide(route: Route, direction: 'forward' | 'back', replace = false): void {
  const start = (document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } }).startViewTransition
  if (!start || matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(route, replace)
  const root = document.documentElement
  root.dataset.slide = direction
  const t = start.call(document, async () => {
    navigate(route, replace)
    await tick()
  })
  void t.finished.finally(() => delete root.dataset.slide)
}
