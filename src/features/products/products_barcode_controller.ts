import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { addStock, findByBarcode, lookUpName, makeScanReader } from './products_barcode_model'
import type { Product } from './products_model'

// Built into Chrome on Android. iPhones don't have it, and the owner chose not to add a library for them (DEC-024).
interface Detector {
  detect(image: HTMLVideoElement): Promise<{ rawValue: string }[]>
}
declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => Detector
  }
}

/** Whether this phone can read barcodes with its camera. If not, the number has to be typed. */
export const canScan = typeof window !== 'undefined' && !!window.BarcodeDetector && !!navigator.mediaDevices

const FRAME_MS = 150
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

function cameraMessage(e: unknown): string {
  const name = e instanceof Error ? e.name : ''
  if (name === 'NotAllowedError') return "The camera is blocked. Allow it for this site in your browser's settings, or type the number."
  if (name === 'NotFoundError') return 'No camera found. Type the number instead.'
  return "The camera can't scan right now. Type the number instead."
}

/** Runs the back camera in the returned video until it reads a barcode, then turns it off and calls `onCode` once. */
export function useBarcodeCamera(onCode: (code: string) => void, handled: string | null) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  const report = useEffectEvent(onCode)

  useEffect(() => {
    // Counts starts and stops, so a start that was overtaken while waiting for the camera turns itself off.
    let run = 0
    let stream: MediaStream | null = null

    function stop() {
      run++
      stream?.getTracks().forEach((t) => t.stop())
      stream = null
    }

    async function start() {
      stop()
      const mine = run
      const read = makeScanReader(handled)
      let failures = 0
      try {
        const detector = new window.BarcodeDetector!({ formats: ['ean_13', 'ean_8', 'upc_a'] })
        const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
        if (mine !== run || !video.current) return opened.getTracks().forEach((t) => t.stop())
        stream = opened
        video.current.srcObject = opened
        await video.current.play()
        setError('')
        while (mine === run) {
          try {
            const code = read((await detector.detect(video.current)).map((b) => b.rawValue))
            failures = 0
            if (code && mine === run) {
              stop()
              navigator.vibrate?.(60)
              return report(code)
            }
          } catch (e) {
            // One bad frame is normal; the detector failing every time is not.
            if (++failures > 10) throw e
          }
          await wait(FRAME_MS)
        }
      } catch (e) {
        if (mine !== run) return
        stop()
        setError(cameraMessage(e))
      }
    }

    // Phones cut the camera when the app goes to the background.
    const onVisibility = () => (document.visibilityState === 'visible' ? start() : stop())
    document.addEventListener('visibilitychange', onVisibility)
    start()
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [handled])

  return { video, error }
}

export type ScanStep =
  | { at: 'scan' }
  | { at: 'looking' }
  | { at: 'known'; product: Product }
  | { at: 'edit'; product: Product }
  | { at: 'new'; barcode: string; name: string | null }

/** One scanning session: scan, then add stock or a new product, then back to scanning. */
export function useScan() {
  const [step, setStep] = useState<ScanStep>({ at: 'scan' })
  const [handled, setHandled] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function found(barcode: string): Promise<void> {
    setHandled(barcode)
    setMessage('')
    setError('')
    setStep({ at: 'looking' })
    try {
      const product = await findByBarcode(barcode)
      setStep(product ? { at: 'known', product } : { at: 'new', barcode, name: await lookUpName(barcode) })
    } catch {
      // Not knowing is not the same as "not in the store", so never offer to add it here.
      setError("Couldn't check that barcode. Check your internet, then move the item away and scan it again.")
      setStep({ at: 'scan' })
    }
  }

  function next(done = ''): void {
    setMessage(done)
    setError('')
    setStep({ at: 'scan' })
  }

  async function add(product: Product, quantity: number): Promise<void> {
    setBusy(true)
    setError('')
    try {
      const saved = await addStock(product, quantity)
      next(saved.tracks_count ? `Added ${quantity}. ${saved.name} now has ${saved.stock_count}.` : `${saved.name} is in stock.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return { step, handled, message, error, setError, busy, found, add, next, edit: (product: Product) => setStep({ at: 'edit', product }) }
}
