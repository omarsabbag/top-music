export type LiveFrom = 'all' | 'favorites' | { setlistId: string }

export type Route =
  | { name: 'library' }
  | { name: 'live'; songId: string; from: LiveFrom }
  | { name: 'songEdit'; songId: string | 'new' }
  | { name: 'setlistEdit'; setlistId: string | 'new' }
  | { name: 'setlist'; setlistId: string }
  | { name: 'settings'; songId: string | null }
  | { name: 'pedal' }
  | { name: 'skins' }
  | { name: 'sync' }
  | { name: 'skinEdit'; skinId: string | 'new' }

const enc = encodeURIComponent
const dec = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '')
  const [path, query = ''] = raw.split('?')
  const params = new URLSearchParams(query)
  const parts = path.split('/').filter(Boolean).map(dec)

  switch (parts[0]) {
    case 'live': {
      if (parts.length !== 2) break
      const f = params.get('from') ?? 'all'
      const from: LiveFrom =
        f === 'favorites' ? 'favorites' : f.startsWith('setlist:') ? { setlistId: f.slice(8) } : 'all'
      return { name: 'live', songId: parts[1], from }
    }
    case 'song':
      if (parts.length === 2) return { name: 'songEdit', songId: parts[1] }
      break
    case 'setlist':
      if (parts.length === 2) return { name: 'setlistEdit', setlistId: parts[1] }
      break
    case 'setlists':
      if (parts.length === 2) return { name: 'setlist', setlistId: parts[1] }
      break
    case 'settings':
      if (parts.length === 1) return { name: 'settings', songId: params.get('song') }
      if (parts.length === 2 && parts[1] === 'pedal') return { name: 'pedal' }
      break
    case 'sync':
      if (parts.length === 1) return { name: 'sync' }
      break
    case 'skins':
      if (parts.length === 1) return { name: 'skins' }
      if (parts.length === 2) return { name: 'skinEdit', skinId: parts[1] }
      break
  }
  return { name: 'library' }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'library':
      return '#/'
    case 'live': {
      const f =
        typeof route.from === 'string' ? route.from : `setlist:${route.from.setlistId}`
      return `#/live/${enc(route.songId)}?from=${enc(f)}`
    }
    case 'songEdit':
      return `#/song/${enc(route.songId)}`
    case 'setlistEdit':
      return `#/setlist/${enc(route.setlistId)}`
    case 'setlist':
      return `#/setlists/${enc(route.setlistId)}`
    case 'settings':
      return route.songId ? `#/settings?song=${enc(route.songId)}` : '#/settings'
    case 'pedal':
      return '#/settings/pedal'
    case 'sync':
      return '#/sync'
    case 'skins':
      return '#/skins'
    case 'skinEdit':
      return `#/skins/${enc(route.skinId)}`
  }
}
