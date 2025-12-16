import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

export async function PUT(req) {
  try {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, profile_picture } = body;

    // Build dynamic update query
    let query = "UPDATE users SET ";
    let params = [];
    let updates = [];

    if (name && name.trim()) {
      updates.push("name = ?");
      params.push(name.trim());
    }

    if (profile_picture !== undefined) {
      updates.push("profile_picture = ?");
      params.push(profile_picture);
    }

    if (updates.length === 0) {
      return Response.json({ error: "No fields to update" }, { status: 400 });
    }

    query += updates.join(", ") + " WHERE id = ?";
    params.push(decoded.id);

    // Update user
    await db.query(query, params);

    return Response.json({ success: true });
  } catch (e) {
    console.error("PUT /api/user/profile error");
    return Response.json({ error: "Failed to update profile", details: e?.message || String(e) }, { status: 500 });
  }
}
