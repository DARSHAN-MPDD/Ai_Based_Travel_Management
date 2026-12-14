const { pool } = require('../config/database');

async function run() {
  try {
    await pool.execute(
      `ALTER TABLE travel_packages ADD COLUMN IF NOT EXISTS category VARCHAR(100)`
    );
    console.log('travel_packages.category column added');
  } catch (e) {
    console.error('Error:', e.message);
    throw e;
  } finally {
    pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
