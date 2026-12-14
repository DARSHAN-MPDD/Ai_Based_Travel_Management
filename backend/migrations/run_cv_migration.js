const { pool } = require('../config/database');
async function run() {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS content_verification (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INT NOT NULL,
        source_name VARCHAR(200),
        source_url VARCHAR(500),
        field_name VARCHAR(100),
        verified_at DATE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_cv_entity (entity_type, entity_id)
      )
    `);
    console.log('content_verification table ready');
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
