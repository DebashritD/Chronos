/** The active profile is remembered per device, so a phone can stay on Work while a laptop stays on Personal. */
const KEY = 'chronos.profile'
const listeners = new Set<() => void>()

export function readSaved(): number | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? Number(raw) : null
  } catch {
    return null
  }
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Remembers the active profile on this device. */
export function saveActiveProfile(id: number): void {
  try {
    localStorage.setItem(KEY, String(id))
  } catch {
    // No storage: the choice lasts until reload.
  }
  listeners.forEach((l) => l())
}

export function clearActiveProfile(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing saved.
  }
  listeners.forEach((l) => l())
}

/** Appends `?profile=` for POST and PUT paths (GETs pass it as a param). */
export function withProfile(path: string, profileId: number | undefined): string {
  return profileId === undefined ? path : `${path}?profile=${profileId}`
}
