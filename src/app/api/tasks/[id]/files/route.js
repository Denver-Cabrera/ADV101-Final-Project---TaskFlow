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
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user can access the task
    const [task] = await db.query(
      "SELECT assigned_to FROM tasks WHERE id = ? AND (assigned_to = ? OR assigned_by = ? OR (assigned_by IS NULL AND assigned_to != ?))",
      [id, decoded.id, decoded.id, decoded.id]
    );
    if (task.length === 0) {
      return Response.json({ error: "Task not found or unauthorized" }, { status: 403 });
    }

    // Get files explicitly linked to this task (include id and owner)
    const [files] = await db.query(
      "SELECT id, user_id, file_path FROM files WHERE task_id = ?",
      [id]
    );

    return Response.json(files);
  } catch (e) {
    console.error("GET /api/tasks/[id]/files error:", e?.message || e);
    return Response.json({ error: "Failed to load files", details: e?.message || String(e) }, { status: 500 });
  }
}