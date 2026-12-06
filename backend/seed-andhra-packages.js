const { pool } = require('./config/database');

const pkgs = [
  { slug: 'tirupati', name: 'Tirupati Pilgrimage Package', cat: 'Heritage', days: 2, desc: 'Darshan at Sri Venkateswara Temple with local transfers.', inc: ['Accommodation (category)','Local transport','Darshan assistance'], exc: ['Travel to Tirupati','Personal expenses'] },
  { slug: 'araku-valley', name: 'Araku Valley Nature Tour', cat: 'Nature', days: 3, desc: 'Coffee plantations, Borra Caves and scenic train journey.', inc: ['Accommodation (category)','Train journey','Sightseeing'], exc: ['Travel to Visakhapatnam','Personal expenses'] },
  { slug: 'visakhapatnam', name: 'Visakhapatnam Coastal Getaway', cat: 'Beach', days: 3, desc: 'RK Beach, Kailasagiri and Araku day trip.', inc: ['Accommodation (category)','Local transport','Sightseeing'], exc: ['Flights','Personal expenses'] },
  { slug: 'gandikota', name: 'Gandikota Canyon Adventure', cat: 'Adventure', days: 2, desc: 'Grand Canyon of India gorge views and fort exploration.', inc: ['Accommodation (category)','Local transport'], exc: ['Travel to Gandikota','Personal expenses'] },
  { slug: 'vijayawada', name: 'Vijayawada Temple & River Tour', cat: 'Heritage', days: 2, desc: 'Kanaka Durga Temple and Prakasam Barrage.', inc: ['Accommodation (category)','Local transport'], exc: ['Travel to Vijayawada','Personal expenses'] }
];

(async () => {
  const c = await pool.getConnection();
  const [states] = await c.execute('SELECT id FROM states WHERE name=?', ['Andhra Pradesh']);
  const sid = states[0].id;
  const [dests] = await c.execute('SELECT id,slug FROM destinations WHERE state_id=?', [sid]);
  const bySlug = Object.fromEntries(dests.map(d => [d.slug, d.id]));
  for (const p of pkgs) {
    const [r] = await c.execute(
      'INSERT INTO travel_packages (destination_id, name, description, duration_days, price_per_person, inclusions, exclusions, category, is_active) VALUES (?,?,?,?,?,?,?,?,?)',
      [bySlug[p.slug], p.name, p.desc, p.days, null, JSON.stringify(p.inc), JSON.stringify(p.exc), p.cat, 1]
    );
    console.log('inserted', p.name, 'id', r.insertId);
  }
  c.release();
  process.exit(0);
})();
