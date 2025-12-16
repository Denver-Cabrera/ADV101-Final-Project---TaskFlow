import db from "@/database/db";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";

export async function GET(req) {
  try {
    const [rows] = await db.query("SELECT id, name FROM tags ORDER BY name ASC");
    return Response.json(rows);
  } catch (e) {
    console.error("GET /api/tags error:", e?.message || e);
    return Response.json({ error: "Failed to load tags" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const decoded = verifyToken(token);
    if (!decoded) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const name = (body.name || "").trim();
    if (!name) return Response.json({ error: "Tag name required" }, { status: 400 });

    // insert if not exists
    const [existing] = await db.query("SELECT id, name FROM tags WHERE name = ?", [name]);
    if (existing.length > 0) return Response.json(existing[0]);

    const [result] = await db.query("INSERT INTO tags (name) VALUES (?)", [name]);
    const id = result.insertId;
    return Response.json({ id, name });
  } catch (e) {
    console.error("POST /api/tags error:", e?.message || e);
    return Response.json({ error: "Failed to create tag" }, { status: 500 });
  }
}
