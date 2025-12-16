export const runtime = "nodejs";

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

    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [rows] = await db.query(
      "SELECT * FROM tasks WHERE assigned_by = ? OR (assigned_by IS NULL AND assigned_to != ?)",
      [decoded.id, decoded.id]
    );

    return Response.json(rows);
  } catch (e) {
    console.error("GET /api/tasks/given error:", e);
    return Response.json(
      { error: "Failed to load given tasks", details: e?.message || String(e) },
      { status: 500 }
    );
  }
}