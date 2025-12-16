import { verifyToken } from "@/lib/auth";
import db from "@/database/db";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function DELETE(req) {
  try {
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const userId = decoded.id;

    // Start transaction to delete user and all related data
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      // Remove project-related cleanup (projects removed from codebase)

      // Delete user's comments
      await connection.query("DELETE FROM comments WHERE user_id = ?", [userId]);

      // Delete user's files
      await connection.query("DELETE FROM files WHERE user_id = ?", [userId]);

      // Delete user's tasks (set assigned_to to null for tasks assigned to them)
      await connection.query("UPDATE tasks SET assigned_to = NULL WHERE assigned_to = ?", [userId]);

      // Projects table removed from application; no project deletion performed

      // Finally, delete the user
      const [result] = await connection.query("DELETE FROM users WHERE id = ?", [userId]);

      if (result.affectedRows === 0) {
        await connection.rollback();
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      await connection.commit();

      // Clear the token cookie
      const response = NextResponse.json({ message: "Account deleted successfully" });
      response.cookies.set("token", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 0,
        path: "/",
      });

      return response;

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error("Error deleting account:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
