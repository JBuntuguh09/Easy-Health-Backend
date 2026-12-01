import { Client } from 'pg';

export async function initializeDatabase() {
  const database = process.env.DB_NAME || 'easy-clinic';

  // Connect to PostgreSQL's default maintenance database
  const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: 'postgres',
  });

  try {
    await client.connect();

    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [database],
    );

    if (result.rowCount === 0) {
      // Database name is safely quoted as an SQL identifier
      const safeDatabase = `"${database.replace(/"/g, '""')}"`;

      await client.query(`CREATE DATABASE ${safeDatabase}`);

      console.log(`Database "${database}" created successfully.`);
    } else {
      console.log(`Database "${database}" already exists.`);
    }
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  } finally {
    await client.end();
  }
}
