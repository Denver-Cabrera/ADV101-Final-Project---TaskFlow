import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

export async function GET(req) {
  try {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user profile including picture
    const [users] = await db.query(
      "SELECT id, name, email, profile_picture FROM users WHERE id = ?",
      [decoded.id]
    );

    if (users.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    return Response.json(users[0]);
  } catch (e) {
    console.error("GET /api/user error");
    return Response.json({ error: "Failed to load user", details: e?.message || String(e) }, { status: 500 });
  }
}
