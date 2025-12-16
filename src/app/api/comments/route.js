import db from "@/database/db";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";

export async function GET(req) {
  try {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const task_id = searchParams.get("task_id");

    if (!task_id) {
      return Response.json({ error: "task_id is required" }, { status: 400 });
    }

    // Verify user has access to this task (task must be assigned to user)
    const [taskCheck] = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND (assigned_to = ? OR assigned_by = ?)",
      [task_id, decoded.id, decoded.id]
    );

    if (taskCheck.length === 0) {
      return Response.json({ error: "Task not found or unauthorized" }, { status: 403 });
    }

    // Get comments with user names
    const [comments] = await db.query(`
      SELECT c.id, c.task_id, c.user_id, c.content, c.created_at,
             u.name as user_name
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at DESC
    `, [task_id]);

    console.log("Comments from DB:", JSON.stringify(comments, null, 2));
    return Response.json(comments);
  } catch (e) {
    console.error("GET /api/comments error:", e?.message || e);
    return Response.json({ error: "Failed to load comments", details: e?.message || String(e) }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { task_id, content } = body;

    if (!task_id || !content) {
      return Response.json({ error: "task_id and content are required" }, { status: 400 });
    }

    // Verify user has access to this task (task must be assigned to user)
    const [taskCheck] = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND (assigned_to = ? OR assigned_by = ?)",
      [task_id, decoded.id, decoded.id]
    );

    if (taskCheck.length === 0) {
      return Response.json({ error: "Task not found or unauthorized" }, { status: 403 });
    }

    // Insert comment
    await db.query(
      "INSERT INTO comments (task_id, user_id, content) VALUES (?, ?, ?)",
      [task_id, decoded.id, content]
    );

    return Response.json({ success: true });
  } catch (e) {
    console.error("POST /api/comments error:", e?.message || e);
    return Response.json({ error: "Failed to create comment", details: e?.message || String(e) }, { status: 500 });
  }
}
