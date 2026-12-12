// All islands on a page share one snapshot. The browser's storage event only
// fires in *other* tabs, so local edits also notify subscribers synchronously.
const empty = new Set<string>()
let snapshot = empty
const listeners = new Set<() => void>()

function refresh() {
  const next = new Set<string>()
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('saved:') && localStorage.getItem(key) === '1') next.add(key.slice(6))
    }
  } catch { return }
  snapshot = next
  listeners.forEach(listener => listener())
}

export function subscribe(listener: () => void) {
  if (!listeners.size) {
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }
}

export const savedIds = () => snapshot
export const serverIds = () => empty
export type SaveChange = {id:string, name:string, saved:boolean, failed:boolean}

export function setSaved(id:string, name:string, saved:boolean) {
  const detail:SaveChange = {id, name, saved, failed:false}
  try {
    if (saved) localStorage.setItem('saved:'+id, '1')
    else localStorage.removeItem('saved:'+id)
  } catch { detail.failed = true }
  // Let the notice capture the adjacent focus target before React removes a row.
  window.dispatchEvent(new CustomEvent('dishsaved', {detail}))
  if (!detail.failed) refresh()
}
