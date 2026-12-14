const { pool } = require('../config/database');

async function run() {
  try {
    const modifyCol = (col, def) => {
      return pool.execute(`ALTER TABLE destinations MODIFY COLUMN ${col} ${def}`).catch(() => {});
    };

    await modifyCol('how_to_reach', 'TEXT');
    await modifyCol('local_culture', 'TEXT');
    await modifyCol('famous_food', 'TEXT');
    await modifyCol('travel_tips', 'TEXT');
    await modifyCol('short_description', 'TEXT');
    console.log('Column sizes updated to TEXT');
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
