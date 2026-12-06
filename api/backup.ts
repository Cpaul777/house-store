// Admin-only manual backup (DEC-010): downloads every table as one JSON file.
import { json, requireAdmin } from './_admin.js'

const TABLES = ['profiles', 'customers', 'products', 'utang_entries'] as const
const PAGE = 1000 // Supabase caps rows per request

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdmin(request)
  if (auth instanceof Response) return auth

  const backup: Record<string, unknown> = { exported_at: new Date().toISOString() }
  for (const table of TABLES) {
    const rows: unknown[] = []
    // Stop only on an empty page: the server may return fewer than PAGE rows per request.
    for (;;) {
      const { data, error } = await auth.db.from(table).select('*').order('id').range(rows.length, rows.length + PAGE - 1)
      if (error) return json({ error: `${table}: ${error.message}` }, 500)
      if (data.length === 0) break
      rows.push(...data)
    }
    backup[table] = rows
  }

  const date = new Date().toISOString().slice(0, 10)
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      'content-type': 'application/json',
      'content-disposition': `attachment; filename="sarisari-backup-${date}.json"`,
    },
  })
}
