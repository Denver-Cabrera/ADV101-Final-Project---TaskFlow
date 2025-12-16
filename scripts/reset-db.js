// Reset database - drop all data and recreate schema
// Usage: node scripts/reset-db.js

import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: 'taskflow'
};

async function run() {
  try {
    const conn = await mysql.createConnection(config);
    console.log('Connected to MySQL');

    // Drop all tables
    console.log('\nDropping all tables...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    
    const [tables] = await conn.query(`
      SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = 'taskflow'
    `);

    for (const table of tables) {
      await conn.query(`DROP TABLE IF EXISTS \`${table.TABLE_NAME}\``);
      console.log(`✓ Dropped table: ${table.TABLE_NAME}`);
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // Recreate schema
    console.log('\nRecreating schema...');
    const schemaPath = path.join(process.cwd(), 'src', 'database', 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    const statements = sql
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      try {
        await conn.query(stmt);
      } catch (e) {
        console.error('Statement failed:', e?.message || e);
      }
    }

    console.log('✓ Schema recreated successfully');

    await conn.end();
    console.log('\n✅ Database has been reset!');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

run();
