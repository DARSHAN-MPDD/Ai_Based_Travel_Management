const { pool } = require('./config/database');

async function checkDestImages() {
  const [rows] = await pool.execute(
    'SELECT id, name, slug, cover_image FROM destinations WHERE cover_image LIKE ? AND cover_image NOT LIKE ?',
    ['/images/%', '/images/destinations/%']
  );
  
  rows.forEach(r => console.log(r.slug, '->', r.cover_image));
  pool.end();
}

checkDestImages().catch(e => { console.error(e); process.exit(1); });