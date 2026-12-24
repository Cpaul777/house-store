import { afterEach, describe, expect, it, vi } from 'vitest'
import { lookUpName, makeScanReader, normalizeBarcode } from './products_barcode_model'

vi.mock('../../utils/supabase', () => ({ supabase: {} }))

const COKE = '4801981118502'
const TUNA = '0748485100043'

describe('normalizeBarcode', () => {
  it('accepts real product barcodes, however they are spaced', () => {
    expect(normalizeBarcode(COKE)).toBe(COKE)
    expect(normalizeBarcode(' 4 801981-118502 ')).toBe(COKE)
    expect(normalizeBarcode('96385074')).toBe('96385074')
  })
  it('gives the 12- and 13-digit forms of one code the same value, so a product is not added twice', () => {
    expect(normalizeBarcode('748485100043')).toBe(TUNA)
    expect(normalizeBarcode(TUNA)).toBe(TUNA)
  })
  it('refuses a mistyped digit, swapped digits, a wrong length and other text', () => {
    for (const bad of ['4801981118503', '4801981181502', '480198111850', '48019811185021', '', 'abc', 'https://x.ph']) expect(normalizeBarcode(bad)).toBeNull()
  })
})

describe('makeScanReader', () => {
  it('needs the same barcode in two frames in a row', () => {
    const read = makeScanReader(null)
    expect([[COKE], [TUNA], [], [TUNA], [TUNA]].map(read)).toEqual([null, null, null, null, TUNA])
  })
  it('never reports something that is not a product barcode', () => {
    const read = makeScanReader(null)
    expect([['4801981118503'], ['4801981118503'], ['4801981118503']].map(read)).toEqual([null, null, null])
  })
  it('ignores the item just handled until it leaves the picture, but reads another one right away', () => {
    const read = makeScanReader(COKE)
    for (let i = 0; i < 20; i++) expect(read([COKE])).toBeNull()
    read([]) // one blurry frame is not "gone"
    expect(read([COKE])).toBeNull()
    expect([[COKE, TUNA], [COKE, TUNA]].map(read)).toEqual([null, TUNA])

    const later = makeScanReader(COKE)
    for (let i = 0; i < 6; i++) later([])
    expect([[COKE], [COKE]].map(later)).toEqual([null, COKE])
  })
})

describe('lookUpName', () => {
  afterEach(() => vi.unstubAllGlobals())
  const answer = (body: unknown, status = 200) => vi.stubGlobal('fetch', async () => Response.json(body, { status }))

  it('returns the name when it is known', async () => {
    answer({ product: { product_name: ' Coke Mismo 290mL ' } })
    expect(await lookUpName(COKE)).toBe('Coke Mismo 290mL')
  })
  it('returns null, never an error, when the name is unknown or the service is down', async () => {
    answer({ status: 0 }, 404)
    expect(await lookUpName(COKE)).toBeNull()
    answer({ product: { product_name: '' } })
    expect(await lookUpName(COKE)).toBeNull()
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch') })
    expect(await lookUpName(COKE)).toBeNull()
  })
})
