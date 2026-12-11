const { pool } = require('./config/database');

async function checkPkgImages() {
  const [rows] = await pool.execute(
    'SELECT id, name, image_url FROM travel_packages WHERE image_url LIKE ? AND image_url NOT LIKE ?',
    ['/images/%', '/images/destinations/%']
  );
  
  rows.forEach(r => console.log(r.name, '->', r.image_url));
  pool.end();
}

checkPkgImages().catch(e => { console.error(e); process.exit(1); });