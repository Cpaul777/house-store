import { useSyncExternalStore } from 'react'

// Personal settings, kept on this phone only (DEC-023). Nothing here is store data.
export interface Preferences {
  theme: 'auto' | 'light' | 'dark'
  text: 'normal' | 'large'
  startTab: 'utang' | 'products'
  showCost: boolean
}

const KEY = 'preferences'
const DEFAULTS: Preferences = { theme: 'auto', text: 'normal', startTab: 'utang', showCost: true }

/** Reads what was saved, falling back to the default for anything missing or not understood. */
export function parsePreferences(saved: string | null): Preferences {
  let p: Record<string, unknown> = {}
  try {
    p = Object(JSON.parse(saved ?? '{}'))
  } catch {
    // damaged: use the defaults
  }
  return {
    theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : DEFAULTS.theme,
    text: p.text === 'large' ? 'large' : DEFAULTS.text,
    startTab: p.startTab === 'products' ? 'products' : DEFAULTS.startTab,
    showCost: p.showCost !== false,
  }
}

function read(): Preferences {
  try {
    return parsePreferences(localStorage.getItem(KEY))
  } catch {
    return DEFAULTS // storage is blocked on this phone
  }
}

let current = read()
const listeners = new Set<() => void>()

/** Puts the theme and text size on the page; index.css does the rest. */
export function applyPreferences(): void {
  document.documentElement.dataset.theme = current.theme
  document.documentElement.dataset.text = current.text
}

export function setPreferences(change: Partial<Preferences>): void {
  current = { ...current, ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // storage is blocked: the change lasts until the app closes
  }
  applyPreferences()
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, () => current)
}
