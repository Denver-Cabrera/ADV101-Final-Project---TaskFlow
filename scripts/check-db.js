// Check users table structure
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

    // Show table structure
    const [columns] = await conn.query(`DESCRIBE users`);
    console.log('Users table columns:');
    console.table(columns);

    await conn.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

run();
