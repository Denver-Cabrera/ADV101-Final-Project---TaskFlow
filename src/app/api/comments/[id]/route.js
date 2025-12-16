import db from "@/database/db";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";

export async function PUT(req, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    console.log("PUT /api/comments/[id] - token:", token ? "exists" : "missing");
    const decoded = verifyToken(token);
    console.log("PUT /api/comments/[id] - decoded:", decoded);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return Response.json({ error: "Content is required" }, { status: 400 });
    }

    // Verify comment belongs to this user
    const [comment] = await db.query(
      "SELECT id, user_id FROM comments WHERE id = ? AND user_id = ?",
      [id, decoded.id]
    );

    console.log("PUT /api/comments/[id] - checking comment id:", id, "with user_id:", decoded.id);
    console.log("PUT /api/comments/[id] - found comments:", comment);

    if (comment.length === 0) {
      console.log("PUT /api/comments/[id] - Comment not found or not owned by user");
      return Response.json({ error: "Comment not found or unauthorized" }, { status: 403 });
    }

    // Update the comment
    await db.query("UPDATE comments SET content = ? WHERE id = ?", [content.trim(), id]);

    return Response.json({ success: true });
  } catch (e) {
    console.error("PUT /api/comments/[id] error:", e?.message || e);
    return Response.json({ error: "Failed to update comment" }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    console.log("DELETE /api/comments/[id] - token:", token ? "exists" : "missing");
    const decoded = verifyToken(token);
    console.log("DELETE /api/comments/[id] - decoded:", decoded);
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify comment belongs to this user
    const [comment] = await db.query(
      "SELECT id, user_id FROM comments WHERE id = ? AND user_id = ?",
      [id, decoded.id]
    );

    console.log("DELETE /api/comments/[id] - checking comment id:", id, "with user_id:", decoded.id);
    console.log("DELETE /api/comments/[id] - found comments:", comment);

    if (comment.length === 0) {
      console.log("DELETE /api/comments/[id] - Comment not found or not owned by user");
      return Response.json({ error: "Comment not found or unauthorized" }, { status: 403 });
    }

    // Delete the comment
    await db.query("DELETE FROM comments WHERE id = ?", [id]);

    return Response.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/comments/[id] error:", e?.message || e);
    return Response.json({ error: "Failed to delete comment", details: e?.message || String(e) }, { status: 500 });
  }
}
