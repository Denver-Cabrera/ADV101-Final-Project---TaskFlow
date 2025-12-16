import fs from "fs";
import path from "path";
import db from "@/database/db";
import { verifyToken } from "@/lib/auth";

export async function POST(req) {
  try {
    const token = req.cookies.get("token")?.value;
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get FormData from request
    const formData = await req.formData();
    const file = formData.get("file");
    const taskId = formData.get("task_id");

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${timestamp}-${file.name}`;
    const filepath = path.join(uploadsDir, filename);

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    fs.writeFileSync(filepath, buffer);

    const fileUrl = `/uploads/${filename}`;

    // Save to database
    let insertId = null;
    try {
      const [result] = await db.query(
        "INSERT INTO files (user_id, task_id, file_path) VALUES (?, ?, ?)",
        [decoded.id, taskId, fileUrl]
      );
      insertId = result.insertId || null;
    } catch (dbError) {
      console.error("Database error:", dbError);
      // File was saved but database insert failed - still return success
      // as file is on disk
    }

    return Response.json({ success: true, id: insertId, filePath: fileUrl, userId: decoded.id });
  } catch (e) {
    console.error("Upload error:", e);
    return Response.json({ error: "Upload failed", details: e.message }, { status: 500 });
  }
}
