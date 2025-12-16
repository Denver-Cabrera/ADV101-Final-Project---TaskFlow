import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

export async function GET(req) {
  try {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's files
    const [files] = await db.query(
      "SELECT id, user_id, file_path, created_at FROM files WHERE user_id = ? ORDER BY created_at DESC",
      [decoded.id]
    );

    return Response.json(files);
  } catch (e) {
    console.error("GET /api/user/files error");
    return Response.json({ error: "Failed to load files", details: e?.message || String(e) }, { status: 500 });
  }
}
