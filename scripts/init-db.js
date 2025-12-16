// Simple DB initializer for TaskFlow
// Usage: node scripts/init-db.js
// Make sure MySQL server is running and credentials in the config below are correct.

import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  // do not set database here because it may not exist yet
};

async function run() {
  try {
    const conn = await mysql.createConnection(config);
    console.log('Connected to MySQL server');

    const schemaPath = path.join(process.cwd(), 'src', 'database', 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    // Split by semicolon; basic splitting assuming no procedure bodies.
    const statements = sql
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      try {
        await conn.query(stmt);
      } catch (e) {
        console.error('Statement failed:', e?.message || e, '\nStatement:', stmt.slice(0,200));
      }
    }

    console.log('Schema applied (or attempted)');
    await conn.end();
  } catch (e) {
    console.error('Failed to initialize DB:', e?.message || e);
    process.exit(1);
  }
}

run();
