// Debug script to check comments table structure and data
// Usage: node scripts/check-comments.js

import mysql from 'mysql2/promise';

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: 'taskflow'
};

async function run() {
  try {
    const conn = await mysql.createConnection(config);
    console.log('Connected to taskflow database\n');

    // Check table structure
    const [columns] = await conn.query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'comments'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('Comments table structure:');
    console.table(columns);

    // Check comments data with user names
    const [comments] = await conn.query(`
      SELECT c.id, c.task_id, c.user_id, c.content, c.created_at, u.name as user_name
      FROM comments c
      JOIN users u ON c.user_id = u.id
      LIMIT 5
    `);

    console.log('\nSample comments (with user_id):');
    console.table(comments);

    await conn.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

run();
