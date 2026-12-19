// All money is integer centavos, PHP only (DEC-008).

/** Parse user input like "12", "12.5" or "1,234.50" into centavos. Returns null if invalid. */
export function parsePesos(input: string): number | null {
  const s = input.trim().replace(/,/g, '').replace(/^₱/, '')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  const [whole, frac = ''] = s.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export function formatPesos(centavos: number): string {
  return peso.format(centavos / 100)
}

/** Centavos as a plain input value, e.g. 1250 -> "12.50", for prefilling a form field. */
export function centavosToInput(centavos: number): string {
  return `${Math.floor(centavos / 100)}.${String(centavos % 100).padStart(2, '0')}`
}
