// Reset user ID auto_increment counter
// Usage: node scripts/reset-user-ids.js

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

    // Check current users
    const [users] = await conn.query('SELECT COUNT(*) as count FROM users');
    console.log(`Current users: ${users[0].count}`);

    if (users[0].count === 0) {
      // No users, reset to 1
      await conn.query('ALTER TABLE users AUTO_INCREMENT = 1');
      console.log('✓ Reset user AUTO_INCREMENT to 1');
    } else {
      // Find the max ID and set counter to max_id + 1
      const [maxId] = await conn.query('SELECT MAX(id) as max_id FROM users');
      const nextId = (maxId[0].max_id || 0) + 1;
      await conn.query(`ALTER TABLE users AUTO_INCREMENT = ${nextId}`);
      console.log(`✓ Reset user AUTO_INCREMENT to ${nextId}`);
    }

    await conn.end();
    console.log('✅ Done!');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

run();
