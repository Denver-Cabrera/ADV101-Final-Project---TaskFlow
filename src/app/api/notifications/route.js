import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

function getToken(req) {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;

  const cookies = Object.fromEntries(
    cookieHeader.split("; ").map(c => {
      const [k, ...v] = c.split("=");
      return [k, decodeURIComponent(v.join("="))];
    })
  );

  return cookies.token || null;
}

export async function GET(req) {
  try {
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const [rows] = await db.query(
      "SELECT id, type, data, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 200",
      [decoded.id]
    );

    const parsed = (rows || []).map(r => ({ ...r, data: r.data ? JSON.parse(r.data) : null }));
    return Response.json(parsed);
  } catch (e) {
    console.error("GET /api/notifications error:", e?.message || e);
    return Response.json({ error: "Failed to load notifications", details: e?.message || String(e) }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const targetUser = body.user_id || decoded.id;
    const type = body.type || 'info';
    const data = body.data ? JSON.stringify(body.data) : null;

    const [result] = await db.query(
      "INSERT INTO notifications (user_id, type, data) VALUES (?, ?, ?)",
      [targetUser, type, data]
    );

    const insertId = result.insertId;
    const [rows] = await db.query("SELECT id, type, data, is_read, created_at FROM notifications WHERE id = ?", [insertId]);
    const row = rows[0] || null;
    if (row && row.data) row.data = JSON.parse(row.data);
    return Response.json(row, { status: 201 });
  } catch (e) {
    console.error("POST /api/notifications error:", e?.message || e);
    return Response.json({ error: "Failed to create notification", details: e?.message || String(e) }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const id = body.id;
    if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

    const isRead = body.is_read ? 1 : 0;

    const [check] = await db.query("SELECT id FROM notifications WHERE id = ? AND user_id = ?", [id, decoded.id]);
    if (check.length === 0) return Response.json({ error: "Not found or unauthorized" }, { status: 404 });

    await db.query("UPDATE notifications SET is_read = ? WHERE id = ?", [isRead, id]);
    const [rows] = await db.query("SELECT id, type, data, is_read, created_at FROM notifications WHERE id = ?", [id]);
    const row = rows[0] || null;
    if (row && row.data) row.data = JSON.parse(row.data);
    return Response.json(row);
  } catch (e) {
    console.error("PUT /api/notifications error:", e?.message || e);
    return Response.json({ error: "Failed to update notification", details: e?.message || String(e) }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const id = url.searchParams.get('id');

    if (id) {
      const [check] = await db.query("SELECT id FROM notifications WHERE id = ? AND user_id = ?", [id, decoded.id]);
      if (check.length === 0) return Response.json({ error: "Not found or unauthorized" }, { status: 404 });
      await db.query("DELETE FROM notifications WHERE id = ?", [id]);
      return Response.json({ ok: true });
    }

    // delete all for user
    await db.query("DELETE FROM notifications WHERE user_id = ?", [decoded.id]);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/notifications error:", e?.message || e);
    return Response.json({ error: "Failed to delete notification(s)", details: e?.message || String(e) }, { status: 500 });
  }
}
