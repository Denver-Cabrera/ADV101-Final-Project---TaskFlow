// Migration to add user_id column to comments table if missing
// Usage: node scripts/add-user-id-to-comments.js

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
    console.log('Connected to taskflow database');

    // Check if user_id column exists in comments table
    const [results] = await conn.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'comments' 
      AND COLUMN_NAME = 'user_id'
    `);

    if (results.length === 0) {
      console.log('user_id column not found. Adding it...');
      
      // Add the user_id column
      await conn.query(`
        ALTER TABLE comments 
        ADD COLUMN user_id INT UNSIGNED NOT NULL AFTER task_id,
        ADD INDEX (user_id),
        ADD CONSTRAINT comments_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      `);
      console.log('✓ Added user_id column to comments table');
    } else {
      console.log('✓ user_id column already exists in comments table');
    }

    await conn.end();
  } catch (error) {
    console.error('Migration error:', error.message);
    process.exit(1);
  }
}

run();
