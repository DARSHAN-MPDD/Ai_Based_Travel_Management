const { pool } = require('./config/database');

const pkgs = [
  { dest: null, name: 'Port Blair & Ross Island Heritage', cat: 'Heritage', days: 3, desc: 'Cellular Jail, Ross Island ruins and Corbyn\'s Cove in Port Blair.', inc: ['Accommodation (category)','Local transport','Sightseeing'], exc: ['Flights','Personal expenses'] },
  { dest: null, name: 'Havelock Island Beach Escape', cat: 'Beach', days: 4, desc: 'Radhanagar Beach, Elephant Beach snorkelling and island hopping.', inc: ['Accommodation (category)','Ferry transfers','Breakfast'], exc: ['Flights to Port Blair','Personal expenses'] },
  { dest: null, name: 'Neil Island Relaxation', cat: 'Nature', days: 3, desc: 'Bharatpur and Laxmanpur beaches with natural rock bridge.', inc: ['Accommodation (category)','Ferry transfers'], exc: ['Flights','Personal expenses'] },
  { dest: null, name: 'Baratang Island Adventure', cat: 'Adventure', days: 2, desc: 'Limestone caves, mangrove creeks and mud volcano.', inc: ['Accommodation (category)','Convoy permit','Local transport'], exc: ['Flights','Personal expenses'] },
  { dest: null, name: 'Andaman Island Hopper', cat: 'Group', days: 6, desc: 'Port Blair, Havelock and Neil combined island circuit.', inc: ['Accommodation (category)','Ferries','Sightseeing'], exc: ['Flights','Personal expenses'] }
];

(async () => {
  const c = await pool.getConnection();
  const [states] = await c.execute('SELECT id FROM states WHERE name=?', ['Andaman and Nicobar Islands']);
  const sid = states[0].id;
  const [dests] = await c.execute('SELECT id,slug FROM destinations WHERE state_id=?', [sid]);
  const bySlug = Object.fromEntries(dests.map(d => [d.slug, d.id]));
  const map = {
    'Port Blair & Ross Island Heritage': 'port-blair',
    'Havelock Island Beach Escape': 'havelock-island',
    'Neil Island Relaxation': 'neil-island',
    'Baratang Island Adventure': 'baratang-island',
    'Andaman Island Hopper': 'port-blair'
  };
  for (const p of pkgs) {
    p.dest = bySlug[map[p.name]];
    const [r] = await c.execute(
      'INSERT INTO travel_packages (destination_id, name, description, duration_days, price_per_person, inclusions, exclusions, category, is_active) VALUES (?,?,?,?,?,?,?,?,?)',
      [p.dest, p.name, p.desc, p.days, null, JSON.stringify(p.inc), JSON.stringify(p.exc), p.cat, 1]
    );
    console.log('inserted', p.name, 'id', r.insertId);
  }
  c.release();
  process.exit(0);
})();
