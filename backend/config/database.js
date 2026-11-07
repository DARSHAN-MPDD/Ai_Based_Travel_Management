
const mysql = require('mysql2/promise');
const config = require('./index');
const fs = require('fs');
const path = require('path');

// Copy the existing database configuration
const dbConfig = { ...config.db };

// Enable secure TLS for cloud database connections
if (process.env.DB_SSL === 'true') {
  const caPath = process.env.DB_SSL_CA_PATH ||
    path.join(__dirname, '..', 'certs', 'isrgrootx1.pem');

  if (!fs.existsSync(caPath)) {
    throw new Error(`Database CA certificate not found: ${caPath}`);
  }

  dbConfig.ssl = {
    ca: fs.readFileSync(caPath),
    rejectUnauthorized: true
  };
}

const pool = mysql.createPool(dbConfig);

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Database connected successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  testConnection,
  query: (sql, params) => pool.execute(sql, params)
};
