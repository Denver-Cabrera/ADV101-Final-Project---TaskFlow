// Delete all comments from the database
// Usage: node scripts/delete-all-comments.js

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

    // Get current comment count
    const [before] = await conn.query('SELECT COUNT(*) as count FROM comments');
    console.log(`Current comments: ${before[0].count}`);

    // Delete all comments
    await conn.query('DELETE FROM comments');
    
    // Reset auto increment
    await conn.query('ALTER TABLE comments AUTO_INCREMENT = 1');

    // Verify deletion
    const [after] = await conn.query('SELECT COUNT(*) as count FROM comments');
    console.log(`Comments after deletion: ${after[0].count}`);

    await conn.end();
    console.log('✅ All comments deleted successfully!');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

run();
