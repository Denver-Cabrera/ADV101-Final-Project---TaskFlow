// Migration to add assigned_by column to tasks table
// Usage: node scripts/add-assigned-by-column.js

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

    // Check if column exists
    const [results] = await conn.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'tasks' 
      AND COLUMN_NAME = 'assigned_by'
    `);

    if (results.length === 0) {
      // Column doesn't exist, add it
      await conn.query(`
        ALTER TABLE tasks 
        ADD COLUMN assigned_by INT UNSIGNED AFTER assigned_to,
        ADD CONSTRAINT tasks_assigned_by_fk FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
      `);
      console.log('✓ Added assigned_by column to tasks table');
    } else {
      console.log('✓ assigned_by column already exists');
    }

    await conn.end();
  } catch (error) {
    console.error('Migration error:', error.message);
    process.exit(1);
  }
}

run();
