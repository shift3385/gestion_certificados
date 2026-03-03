const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5435,
  user: 'postgres',
  password: 'admin123',
  database: 'postgres', // Connect to default postgres DB
});

async function createDatabase() {
  try {
    await client.connect();
    console.log('Connected to PostgreSQL');
    
    const dbName = 'gestion_certificados';
    
    // Check if database exists
    const checkRes = await client.query(`SELECT 1 FROM pg_database WHERE datname = '${dbName}'`);
    if (checkRes.rowCount === 0) {
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database ${dbName} created successfully`);
    } else {
      console.log(`Database ${dbName} already exists`);
    }
  } catch (err) {
    console.error('Error creating database:', err);
  } finally {
    await client.end();
  }
}

createDatabase();
