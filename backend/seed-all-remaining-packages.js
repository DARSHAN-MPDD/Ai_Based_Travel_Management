const { pool } = require('./config/database');

const skip = new Set(['Karnataka','Andhra Pradesh']);
const catMap = {
  'Hill Station': 'Nature',
  'Beach': 'Beach',
  'Heritage': 'Heritage',
  'Wildlife': 'Wildlife',
  'Temple': 'Heritage',
  'City': 'Family',
  'Island': 'Beach',
  'Waterfall': 'Nature',
  'National Park': 'Wildlife',
  'Valley': 'Nature',
  'Lake': 'Nature'
};

(async () => {
  const c = await pool.getConnection();
  const [states] = await c.execute('SELECT id,name FROM states ORDER BY name');
  let total = 0;
  for (const st of states) {
    if (skip.has(st.name)) continue;
    const [dests] = await c.execute('SELECT id,name,category,slug FROM destinations WHERE state_id=?', [st.id]);
    for (const d of dests) {
      const cat = catMap[d.category] || 'Family';
      const name = d.name + ' Tour Package';
      const desc = 'Explore ' + d.name + ' in ' + st.name + '. Itinerary, accommodation and transport details available on request.';
      const inc = ['Accommodation (category)', 'Local transport', 'Sightseeing'];
      const exc = ['Travel to destination', 'Personal expenses', 'Meals not listed'];
      const [r] = await c.execute(
        'INSERT INTO travel_packages (destination_id, name, description, duration_days, price_per_person, inclusions, exclusions, category, is_active) VALUES (?,?,?,?,?,?,?,?,?)',
        [d.id, name, desc, 3, null, JSON.stringify(inc), JSON.stringify(exc), cat, 1]
      );
      total++;
    }
    console.log('done region:', st.name, 'packages:', dests.length);
  }
  c.release();
  console.log('TOTAL INSERTED:', total);
  process.exit(0);
})();
