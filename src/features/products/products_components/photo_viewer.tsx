import { useEffect, useRef } from 'react'

/** The full photo in a native dialog, which handles Escape, the phone's back gesture and returning focus. */
export function PhotoViewer({ name, src, onClose }: { name: string; src: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => dialog.current?.showModal(), [])

  return (
    // The content fills the dialog, so a click on the dialog itself is a click on the backdrop.
    <dialog ref={dialog} className="viewer" aria-label={`Photo of ${name}`} onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <img src={src} alt={name} />
      <div className="bar">
        <strong>{name}</strong>
        <button onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  )
}
