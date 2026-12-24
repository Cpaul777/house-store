import { useBarcodeCamera } from '../products_barcode_controller'

export function BarcodeCamera({ onCode, handled = null }: { onCode: (code: string) => void; handled?: string | null }) {
  const { video, error } = useBarcodeCamera(onCode, handled)
  if (error) return <p className="error" role="alert">{error}</p>
  return (
    <>
      <video ref={video} className="camera" muted playsInline aria-label="Camera" />
      <p className="hint">Point the camera at the barcode and hold it still.</p>
    </>
  )
}
