import { describe, expect, it } from 'vitest'
import { checkFile } from './rules.mjs'

const rules = (file, text) => checkFile(file, text).map((f) => f.rule)

describe('codebase rules', () => {
  it('passes code that follows the layout', () => {
    expect(rules('src/features/utang/utang_view.tsx', "import { useUtang } from './utang_controller'\nimport { formatPesos } from '../../utils/money'\n")).toEqual([])
    expect(rules('src/features/login/login_model.ts', "import type { Session } from '@supabase/supabase-js'\nimport { supabase } from '../../utils/supabase'\n")).toEqual([])
  })
  it('blocks one feature importing another', () => {
    expect(rules('src/features/utang/utang_view.tsx', "import { x } from '../products/products_model'")).toContain('feature-isolation')
  })
  it('blocks views and components reaching for data directly', () => {
    expect(rules('src/features/utang/utang_view.tsx', "import { supabase } from '../../utils/supabase'")).toContain('view-no-data')
    expect(rules('src/features/utang/utang_components/a_b.tsx', "import { callApi } from '../../../utils/api'")).toContain('view-no-data')
  })
  it('keeps a single Supabase client', () => {
    expect(rules('src/features/utang/utang_model.ts', "import { createClient } from '@supabase/supabase-js'")).toContain('one-client')
  })
  it('keeps the secret key out of the browser', () => {
    expect(rules('src/utils/x.ts', 'const k = process.env.SUPABASE_SECRET_KEY')).toContain('secret-key')
    expect(rules('api/x.ts', 'const k = process.env.VITE_SUPABASE_SECRET_KEY')).toContain('secret-key')
    expect(rules('src/utils/x.ts', "import { requireAdmin } from '../../api/_admin'")).toContain('no-api-in-src')
  })
  it('keeps money conversion in money.ts', () => {
    expect(rules('src/features/products/products_view.tsx', 'const p = (c / 100).toFixed(2)')).toContain('money')
    expect(rules('src/utils/money.ts', 'return centavos / 100')).toEqual([])
  })
  it('never updates utang entries', () => {
    expect(rules('src/features/utang/utang_model.ts', "await supabase.from('utang_entries').update({ amount: 1 }).eq('id', id)")).toContain('utang-append-only')
  })
  it('enforces snake_case and the feature prefix', () => {
    expect(rules('src/features/utang/CustomerList.tsx', '')).toEqual(expect.arrayContaining(['snake-case', 'feature-prefix']))
    expect(rules('src/features/utang/parts/a.tsx', '')).toContain('feature-prefix')
  })
})
