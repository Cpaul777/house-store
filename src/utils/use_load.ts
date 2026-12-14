import { useEffect } from 'react'

/** Runs `load` now and again whenever the app comes back on screen, so a phone left open doesn't show old prices or balances. */
export function useLoad(load: () => unknown): void {
  useEffect(() => {
    load()
    const onShow = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [load])
}
