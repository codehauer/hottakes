/** Admin links of parties created in this browser (localStorage). */
const KEY = 'hottakes.myParties'

export interface StoredParty {
  slug: string
  key: string
}

export function loadMyParties(): StoredParty[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((p) => typeof p?.slug === 'string' && typeof p?.key === 'string') : []
  } catch {
    return []
  }
}

export function rememberParty(slug: string, key: string) {
  const list = loadMyParties().filter((p) => p.slug !== slug)
  list.unshift({ slug, key })
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)))
}
