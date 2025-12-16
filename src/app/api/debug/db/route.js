import db from '@/database/db';

export async function GET() {
  try {
    const [rows] = await db.query('SELECT 1 as ok');
    return Response.json({ ok: true, rows });
  } catch (e) {
    console.error('GET /api/debug/db error:', e?.message || e);
    return Response.json({ ok: false, error: e?.message || String(e) }, { status: 500 });
  }
}
