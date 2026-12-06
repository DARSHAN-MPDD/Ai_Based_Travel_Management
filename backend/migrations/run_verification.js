const { pool } = require('../config/database');

async function tableExists(t) {
  const [r] = await pool.execute(
    `SELECT COUNT(*) c FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?`,
    [t]
  );
  return r[0].c > 0;
}

async function run() {
  if (!(await tableExists('content_verification'))) {
    await pool.execute(`CREATE TABLE content_verification (
      id INT AUTO_INCREMENT PRIMARY KEY,
      entity_type VARCHAR(50) NOT NULL,
      entity_id INT NOT NULL,
      source_name VARCHAR(255),
      source_url VARCHAR(500),
      field_name VARCHAR(100),
      verified_at DATE,
      notes TEXT,
      INDEX idx_entity (entity_type, entity_id)
    )`);
  }
  console.log('content_verification table ready');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
