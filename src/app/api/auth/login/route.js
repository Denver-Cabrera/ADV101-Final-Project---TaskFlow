import { NextResponse } from "next/server";
import db from "@/database/db";
import { verifyPassword, generateToken } from "@/lib/auth";

export async function POST(req) {
  try {
    const { email, password } = await req.json();

    const [user] = await db.query("SELECT * FROM users WHERE email=?", [email]);
    if (user.length === 0)
      return NextResponse.json({ error: "Invalid email" }, { status: 404 });

    const valid = await verifyPassword(password, user[0].password_hash);
    if (!valid)
      return NextResponse.json({ error: "Invalid password" }, { status: 400 });

    const token = generateToken(user[0]);

    const response = NextResponse.json({ token });
    response.cookies.set("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60, // 7 days
      sameSite: "lax",
      path: "/",
    });
    return response;
  } catch (e) {
    console.error("Login route error:", e?.message || e);
    return NextResponse.json({ error: "Server error", details: e?.message || String(e) }, { status: 500 });
  }
}
