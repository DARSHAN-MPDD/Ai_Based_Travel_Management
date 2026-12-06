const { pool } = require('../config/database');
async function run() {
  const c = await pool.getConnection();
  await c.execute('ALTER TABLE travel_packages MODIFY price_per_person DECIMAL(10,2) NULL');
  const [cols] = await c.execute("SHOW COLUMNS FROM travel_packages LIKE 'category'");
  if (!cols.length) {
    await c.execute('ALTER TABLE travel_packages ADD COLUMN category VARCHAR(50) NULL');
  }
  console.log('migration done');
  c.release();
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
