const { pool } = require('./config/database');

const pkgs = [
  { dest: 210, name: 'Bengaluru City Explorer', cat: 'Family', days: 3, desc: 'Explore Bengaluru\'s gardens, palaces and tech hubs over 3 days. Includes city sightseeing and local experiences.', inc: ['Accommodation (category)','Local transport','Sightseeing'], exc: ['Flights','Personal expenses','Meals not listed'], tips: 'Price on Request' },
  { dest: 212, name: 'Coorg Nature Escape', cat: 'Nature', days: 3, desc: 'Coffee plantations, Abbey Falls and Dubare. Relax in the hills of Coorg.', inc: ['Accommodation (category)','Breakfast','Local transfers'], exc: ['Travel to Coorg','Personal expenses'], tips: 'Price on Request' },
  { dest: 214, name: 'Gokarna Beach Holiday', cat: 'Beach', days: 4, desc: 'Beach hopping in Gokarna: Om Beach, Kudle Beach and temple visits.', inc: ['Accommodation (category)','Breakfast','Beach activities'], exc: ['Travel to Gokarna','Personal expenses'], tips: 'Price on Request' },
  { dest: 213, name: 'Hampi Heritage Tour', cat: 'Heritage', days: 3, desc: 'UNESCO World Heritage ruins of Hampi: Virupaksha Temple, Vittala Temple, royal enclosures.', inc: ['Accommodation (category)','Local transport','Guide'], exc: ['Travel to Hampi','Personal expenses'], tips: 'Price on Request' },
  { dest: 211, name: 'Mysuru Royal Heritage', cat: 'Heritage', days: 2, desc: 'Mysuru Palace, Chamundi Hills, Brindavan Gardens and silk/sandalwood shopping.', inc: ['Accommodation (category)','Local transport','Sightseeing'], exc: ['Travel to Mysuru','Personal expenses'], tips: 'Price on Request' }
];

(async () => {
  const c = await pool.getConnection();
  for (const p of pkgs) {
    const [r] = await c.execute(
      'INSERT INTO travel_packages (destination_id, name, description, duration_days, price_per_person, inclusions, exclusions, category, is_active) VALUES (?,?,?,?,?,?,?,?,?)',
      [p.dest, p.name, p.desc, p.days, null, JSON.stringify(p.inc), JSON.stringify(p.exc), p.cat, 1]
    );
    console.log('inserted', p.name, 'id', r.insertId);
  }
  c.release();
  process.exit(0);
})();
