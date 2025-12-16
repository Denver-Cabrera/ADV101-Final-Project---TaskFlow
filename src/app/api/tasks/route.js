export const runtime = "nodejs";

import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

/* ===== helper ===== */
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

/* ================= GET TASKS ================= */
export async function GET(req) {
  try {
    const token = getToken(req);
    const decoded = verifyToken(token);

    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [rows] = await db.query(
      "SELECT * FROM tasks WHERE assigned_to = ?",
      [decoded.id]
    );

    return Response.json(rows);
  } catch (e) {
    console.error("GET /api/tasks error:", e);
    return Response.json(
      { error: "Failed to load tasks", details: e?.message || String(e) },
      { status: 500 }
    );
  }
}

/* ================= CREATE TASK ================= */
export async function POST(req) {
  try {
    const token = getToken(req);
    const decoded = verifyToken(token);

    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, description, due_date, assigned_to } = await req.json();

    // validate assigned user if provided
    if (assigned_to) {
      const [user] = await db.query(
        "SELECT id FROM users WHERE id = ?",
        [assigned_to]
      );

      if (user.length === 0) {
        return Response.json(
          { error: "Assigned user not found" },
          { status: 400 }
        );
      }
    }

    const [insertResult] = await db.query(
      "INSERT INTO tasks (assigned_to, title, description, due_date, assigned_by) VALUES (?,?,?,?,?)",
      [assigned_to || decoded.id, title, description, due_date, decoded.id]
    );

    const taskId = insertResult?.insertId || null;

    // Create a notification for the assignee if they are a different user
    let notificationCreated = false;
    try {
      const assigneeId = assigned_to ? parseInt(assigned_to, 10) : decoded.id;
      if (assigneeId && assigneeId !== decoded.id && taskId) {
        // get assigner name
        const [assignerRows] = await db.query("SELECT id, name FROM users WHERE id = ?", [decoded.id]);
        const assigner = assignerRows && assignerRows[0] ? assignerRows[0] : { id: decoded.id, name: 'Someone' };
        const message = `${assigner.name} assigned you the task \"${String(title || '').slice(0,200)}\"`;
        const payload = JSON.stringify({ taskId, title, assigned_by: decoded.id, assigned_by_name: assigner.name, message });
        await db.query(
          "INSERT INTO notifications (user_id, type, data) VALUES (?,?,?)",
          [assigneeId, 'task_assigned', payload]
        );
        notificationCreated = true;
      }
    } catch (notifErr) {
      console.error('Failed to create notification for task assignee:', notifErr?.message || notifErr);
      // don't fail the task creation if notification fails
    }

    return Response.json({ success: true, id: taskId, notificationCreated });
  } catch (e) {
    console.error("POST /api/tasks error:", e);
    return Response.json(
      { error: "Failed to create task", details: e?.message || String(e) },
      { status: 500 }
    );
  }
}
