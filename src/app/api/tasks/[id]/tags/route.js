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

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // verify access to task (assignee or assigner)
    const [task] = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND (assigned_to = ? OR assigned_by = ?)",
      [id, decoded.id, decoded.id]
    );
    if (task.length === 0) return Response.json({ error: "Task not found or unauthorized" }, { status: 403 });

    const [tags] = await db.query(
      `SELECT t.id, t.name FROM tags t
       JOIN task_tags tt ON tt.tag_id = t.id
       WHERE tt.task_id = ? ORDER BY t.name ASC`,
      [id]
    );
    return Response.json(tags);
  } catch (e) {
    console.error("GET /api/tasks/[id]/tags error:", e?.message || e);
    return Response.json({ error: "Failed to load tags" }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const { id } = await params;
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    let tagId = body.tag_id || null;
    const name = (body.name || "").trim();

    // verify task access
    const [task] = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND (assigned_to = ? OR assigned_by = ?)",
      [id, decoded.id, decoded.id]
    );
    if (task.length === 0) return Response.json({ error: "Task not found or unauthorized" }, { status: 403 });

    // If name provided, create/find tag
    if (!tagId && name) {
      const [existing] = await db.query("SELECT id FROM tags WHERE name = ?", [name]);
      if (existing.length > 0) tagId = existing[0].id;
      else {
        const [res] = await db.query("INSERT INTO tags (name) VALUES (?)", [name]);
        tagId = res.insertId;
      }
    }

    if (!tagId) return Response.json({ error: "tag_id or name required" }, { status: 400 });

    // insert mapping if not exists
    await db.query("INSERT IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)", [id, tagId]);
    const [tags] = await db.query(
      `SELECT t.id, t.name FROM tags t JOIN task_tags tt ON tt.tag_id = t.id WHERE tt.task_id = ? ORDER BY t.name ASC`,
      [id]
    );
    return Response.json(tags);
  } catch (e) {
    console.error("POST /api/tasks/[id]/tags error:", e?.message || e);
    return Response.json({ error: "Failed to add tag" }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const { id } = await params; // task id
    // tag id provided as query param tag_id
    const url = new URL(req.url);
    const tagId = url.searchParams.get("tag_id");
    if (!tagId) return Response.json({ error: "tag_id query required" }, { status: 400 });

    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // verify task access
    const [task] = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND (assigned_to = ? OR assigned_by = ?)",
      [id, decoded.id, decoded.id]
    );
    if (task.length === 0) return Response.json({ error: "Task not found or unauthorized" }, { status: 403 });

    await db.query("DELETE FROM task_tags WHERE task_id = ? AND tag_id = ?", [id, tagId]);
    const [tags] = await db.query(
      `SELECT t.id, t.name FROM tags t JOIN task_tags tt ON tt.tag_id = t.id WHERE tt.task_id = ? ORDER BY t.name ASC`,
      [id]
    );
    return Response.json(tags);
  } catch (e) {
    console.error("DELETE /api/tasks/[id]/tags error:", e?.message || e);
    return Response.json({ error: "Failed to remove tag" }, { status: 500 });
  }
}
