import db from "@/database/db";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    const idNum = parseInt(id, 10);
    if (Number.isNaN(idNum)) {
      return Response.json({ error: "Invalid task id" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [rows] = await db.query(
      "SELECT t.* FROM tasks t WHERE t.id = ? AND t.assigned_to = ?",
      [idNum, decoded.id]
    );
    if (rows.length === 0) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }
    return Response.json(rows[0]);
  } catch (e) {
    console.error("GET /api/tasks/[id] error:", e?.message || e);
    return Response.json({ error: "Failed to load task", details: e?.message || String(e) }, { status: 500 });
  }
}

export async function PUT(req, { params }) {
  try {
    const { id } = await params;
    const idNum = parseInt(id, 10);
    if (Number.isNaN(idNum)) {
      return Response.json({ error: "Invalid task id" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [taskRows] = await db.query("SELECT id, assigned_to, assigned_by, status, title FROM tasks WHERE id=?", [idNum]);
    if (!taskRows || taskRows.length === 0) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }
    const tRow = taskRows[0];
    const oldStatus = tRow.status;

    if (tRow.assigned_by == null && decoded.id !== tRow.assigned_to) {
      await db.query("UPDATE tasks SET assigned_by=? WHERE id=?", [decoded.id, idNum]);
      tRow.assigned_by = decoded.id;
    }

    if (!(tRow.assigned_to === decoded.id || tRow.assigned_by === decoded.id)) {
      return Response.json({ error: "Task not found or unauthorized", debug: { requesterId: decoded.id, assigned_to: tRow.assigned_to, assigned_by: tRow.assigned_by } }, { status: 403 });
    }

    const body = await req.json();
    await db.query(
      "UPDATE tasks SET title=?, description=?, status=?, due_date=? WHERE id=?",
      [body.title, body.description, body.status, body.due_date, idNum]
    );

    // Create notification if task is turned in
    if (body.status === "turned_in" && oldStatus !== "turned_in" && tRow.assigned_by) {
      try {
        const [userRows] = await db.query("SELECT name FROM users WHERE id = ?", [decoded.id]);
        const userName = userRows && userRows.length > 0 ? userRows[0].name : "User";
        const taskData = { 
          task_id: idNum, 
          task_name: tRow.title,
          user_name: userName,
          status: "turned_in" 
        };
        await db.query(
          "INSERT INTO notifications (user_id, type, data) VALUES (?, ?, ?)",
          [tRow.assigned_by, "task_turned_in", JSON.stringify(taskData)]
        );
      } catch (notifError) {
        console.error("Failed to create turned_in notification:", notifError?.message);
      }
    }

    return Response.json({ success: true });
  } catch (e) {
    console.error("PUT /api/tasks/[id] error:", e?.message || e);
    return Response.json({ error: "Failed to update task", details: e?.message || String(e) }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  console.log("=== DELETE /api/tasks/[id] START ===");
  try {
    const { id } = await params;
    const idNum = parseInt(id, 10);
    console.log("DELETE /api/tasks/[id] id:", id, "idNum:", idNum);
    if (Number.isNaN(idNum)) {
      console.error("DELETE /api/tasks/[id] invalid id (NaN):", id);
      return Response.json({ error: "Invalid task id" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    console.debug("DELETE /api/tasks/[id] token present:", !!token);
    const decoded = verifyToken(token);
    console.debug("DELETE /api/tasks/[id] decoded token:", decoded && decoded.id);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [taskRows] = await db.query("SELECT id, assigned_to, assigned_by FROM tasks WHERE id=?", [idNum]);
    if (!taskRows || taskRows.length === 0) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }
    const tRow = taskRows[0];

    if (tRow.assigned_by == null && decoded.id !== tRow.assigned_to) {
      await db.query("UPDATE tasks SET assigned_by=? WHERE id=?", [decoded.id, idNum]);
      tRow.assigned_by = decoded.id;
    }

    if (!(tRow.assigned_to === decoded.id || tRow.assigned_by === decoded.id)) {
      return Response.json({ error: "Task not found or unauthorized", debug: { requesterId: decoded.id, assigned_to: tRow.assigned_to, assigned_by: tRow.assigned_by } }, { status: 403 });
    }

    await db.query("DELETE FROM tasks WHERE id=?", [idNum]);
    console.log("DELETE /api/tasks/[id] success:", idNum);
    return Response.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/tasks/[id] error:", e?.message || e);
    console.error("=== DELETE /api/tasks/[id] END WITH ERROR ===");
    return Response.json({ error: "Failed to delete task", details: e?.message || String(e) }, { status: 500 });
  }
}
