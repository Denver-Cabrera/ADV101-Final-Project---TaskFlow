import { NextResponse } from "next/server";
import { verifyToken } from "./src/lib/auth";
import db from "./src/database/db";

export async function middleware(req) {
  const protectedPaths = ["/dashboard", "/tasks"];

  if (protectedPaths.some(path => req.nextUrl.pathname.startsWith(path))) {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    if (!token || !decoded) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    // Check if user still exists in database
    try {
      const [user] = await db.query("SELECT id FROM users WHERE id = ?", [decoded.id]);
      if (user.length === 0) {
        return NextResponse.redirect(new URL("/login", req.url));
      }
    } catch (e) {
      console.error("Middleware database check error:", e?.message || e);
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }
  return NextResponse.next();
}
