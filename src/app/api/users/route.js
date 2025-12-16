import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

export async function GET(req) {
  try {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get all users (for task assignment)
    const [users] = await db.query(
      "SELECT id, name, email FROM users ORDER BY name ASC"
    );

    return Response.json(users);
  } catch (e) {
    console.error("GET /api/users error:", e?.message || e);
    return Response.json({ error: "Failed to load users", details: e?.message || String(e) }, { status: 500 });
  }
}
