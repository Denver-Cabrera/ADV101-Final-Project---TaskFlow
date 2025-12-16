import fs from "fs";
import path from "path";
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

export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const token = getToken(req);
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Find the file and ensure the requester is the uploader
    const [rows] = await db.query("SELECT id, user_id, file_path FROM files WHERE id = ?", [id]);
    if (rows.length === 0) return Response.json({ error: "File not found" }, { status: 404 });
    const file = rows[0];
    if (file.user_id !== decoded.id) return Response.json({ error: "Forbidden" }, { status: 403 });

    // Delete DB record
    await db.query("DELETE FROM files WHERE id = ?", [id]);

    // Remove file from disk if exists
    try {
      const uploadsDir = path.join(process.cwd(), "public");
      const fullPath = path.join(uploadsDir, file.file_path.replace(/^\//, ""));
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    } catch (e) {
      console.error("Failed to unlink file:", e);
    }

    return Response.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/files/[id] error:", e);
    return Response.json({ error: "Failed to delete file", details: e?.message || String(e) }, { status: 500 });
  }
}
