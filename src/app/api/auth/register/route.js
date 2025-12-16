import db from "@/database/db";
import { hashPassword } from "@/lib/auth";

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, email, password, profile_picture } = body;

    if (!name || !email || !password) {
      return Response.json({ error: "All fields required" }, { status: 400 });
    }

    const [exists] = await db.query("SELECT id FROM users WHERE email=?", [
      email,
    ]);
    if (exists.length > 0)
      return Response.json({ error: "Email already in use" }, { status: 409 });

    const hashed = await hashPassword(password);

    await db.query(
      "INSERT INTO users (name, email, password_hash, profile_picture) VALUES (?,?,?,?)",
      [name, email, hashed, profile_picture || null]
    );

    return Response.json({ success: true });
  } catch (e) {
    // Log error server-side for debugging
    console.error("Register route error:", e?.message || e);
    // Return minimal error to client; include message in dev for debugging
    return Response.json(
      { error: "Server error", details: e?.message || String(e) },
      { status: 500 }
    );
  }
}
