const { pool } = require('../config/database');
async function run() {
  try {
    const [states] = await pool.execute('SELECT COUNT(*) AS c FROM states');
    console.log('States:', states[0].c);
    const [dests] = await pool.execute('SELECT COUNT(*) AS c FROM destinations');
    console.log('Destinations:', dests[0].c);
    const [pkgs] = await pool.execute('SELECT COUNT(*) AS c FROM travel_packages');
    console.log('Packages:', pkgs[0].c);
    const [imgs] = await pool.execute('SELECT COUNT(*) AS c FROM destination_images');
    console.log('Destination images:', imgs[0].c);
    const [atts] = await pool.execute('SELECT COUNT(*) AS c FROM attractions');
    console.log('Attractions:', atts[0].c);

    console.log('\nTop states by destination count:');
    const [byState] = await pool.execute(`
      SELECT s.name, COUNT(d.id) AS cnt
      FROM states s LEFT JOIN destinations d ON d.state_id=s.id
      GROUP BY s.id ORDER BY cnt DESC LIMIT 10
    `);
    byState.forEach(r => console.log('  ', r.name, '-', r.cnt));

    console.log('\nSample destinations:');
    const [sample] = await pool.execute('SELECT id,name,slug,district,category,state_id FROM destinations LIMIT 10');
    sample.forEach(r => console.log('  ', r.id, r.name, '|', r.slug, '|', r.district, '|', r.category));
  } catch (e) {
    console.error(e.message);
  } finally {
    pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
