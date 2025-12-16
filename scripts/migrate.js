// Migrate database to add profile_picture column
// Usage: node scripts/migrate.js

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
      WHERE TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'profile_picture'
    `);

    if (results.length === 0) {
      // Column doesn't exist, add it
      await conn.query(`
        ALTER TABLE users 
        ADD COLUMN profile_picture VARCHAR(1024) AFTER password_hash
      `);
      console.log('✓ Added profile_picture column to users table');
    } else {
      console.log('✓ profile_picture column already exists');
    }

    await conn.end();
  } catch (error) {
    console.error('Migration error:', error.message);
    process.exit(1);
  }
}

run();
