const { pool } = require('./config/database');

const data = {
  'daman': {
    short: 'Coastal town with Portuguese-era forts and beaches.',
    detail: 'Daman is a coastal town and part of the UT of Dadra and Nagar Haveli and Daman and Diu, known for its Portuguese-era forts (Moti Daman, Nani Daman), beaches and churches.',
    best: 'October to March',
    how: 'By road: from Mumbai/Surat via NH. By rail: nearest Vapi. By air: nearest Mumbai/Surat. (Schedules: Pending Verification)',
    culture: 'Portuguese colonial heritage mixed with Gujarati culture.',
    food: 'Seafood, Gujarati and Portuguese-influenced dishes.',
    tips: 'Carry ID; beaches can be crowded on weekends; avoid swimming in rough seas.',
    attractions: ['Moti Daman Fort','Nani Daman Fort','Devka Beach'],
    source: 'https://tourism.dnhdd.gov.in/'
  },
  'diu': {
    short: 'Island town with Portuguese fort, beaches and churches.',
    detail: 'Diu is an island town known for Diu Fort, St. Paul\'s Church, Naida Caves and beaches like Nagoa. It offers a relaxed coastal atmosphere with Portuguese heritage.',
    best: 'October to March',
    how: 'By road: from Una (Gujarat) via bridge. By air: Diu Airport (DIU). By rail: nearest Veraval/Una. (Schedules: Pending Verification)',
    culture: 'Portuguese and Gujarati coastal culture.',
    food: 'Seafood, Portuguese-influenced dishes, Gujarati thali.',
    tips: 'Rent scooter to explore; check tide timings; carry sunscreen.',
    attractions: ['Diu Fort','Nagoa Beach','Naida Caves'],
    source: 'https://tourism.dnhdd.gov.in/'
  },
  'dudhni-lake': {
    short: 'Scenic lake in Dadra and Nagar Haveli with water sports.',
    detail: 'Dudhni Lake is a reservoir in Dadra and Nagar Haveli known for water sports, boating and scenic surroundings. It is a popular day-trip spot.',
    best: 'October to March',
    how: 'By road: from Silvassa (approx. 20 km). By rail: nearest Vapi. By air: nearest Mumbai/Surat. (Schedules: Pending Verification)',
    culture: 'Tribal and local communities; eco-tourism.',
    food: 'Local tribal cuisine; limited options.',
    tips: 'Check water sports availability; carry cash; avoid monsoon.',
    attractions: ['Boating','Water Sports','Lakeside Views'],
    source: 'https://tourism.dnhdd.gov.in/'
  },
  'jampore-beach': {
    short: 'Quiet beach near Daman with black sand.',
    detail: 'Jampore Beach near Daman is known for its black sand and calm waters, popular for horse rides and sunset views. It is less crowded than Devka Beach.',
    best: 'October to March',
    how: 'By road: near Daman (approx. 5 km). By rail: nearest Vapi. By air: nearest Mumbai/Surat. (Schedules: Pending Verification)',
    culture: 'Coastal leisure culture.',
    food: 'Beach shacks with seafood and snacks.',
    tips: 'Check tide levels; avoid swimming far; carry sunscreen.',
    attractions: ['Black Sand Beach','Horse Rides','Sunset Views'],
    source: 'https://tourism.dnhdd.gov.in/'
  },
  'silvassa': {
    short: 'Capital of Dadra and Nagar Haveli with tribal culture and gardens.',
    detail: 'Silvassa is the capital of Dadra and Nagar Haveli, known for tribal culture, Vanganga Lake Garden, and proximity to wildlife sanctuaries. It is a quiet town with Portuguese heritage.',
    best: 'October to March',
    how: 'By road: from Mumbai/Surat via NH. By rail: nearest Vapi. By air: nearest Mumbai/Surat. (Schedules: Pending Verification)',
    culture: 'Tribal (Warli) art and culture; Portuguese heritage.',
    food: 'Tribal cuisine, local snacks.',
    tips: 'Visit Vanganga Lake Garden; carry cash; limited ATMs.',
    attractions: ['Vanganga Lake Garden','Tribal Museum','Lion Safari Park (nearby)'],
    source: 'https://tourism.dnhdd.gov.in/'
  }
};

(async () => {
  const c = await pool.getConnection();
  const today = new Date().toISOString().slice(0,10);
  for (const [slug, v] of Object.entries(data)) {
    const [rows] = await c.execute('SELECT id FROM destinations WHERE slug=?', [slug]);
    if (!rows.length) { console.log('not found', slug); continue; }
    const destId = rows[0].id;
    await c.execute(`UPDATE destinations SET
      short_description=?, detailed_description=?, best_time=?, how_to_reach=?, local_culture=?, famous_food=?, travel_tips=?
      WHERE id=?`,
      [v.short, v.detail, v.best, v.how, v.culture, v.food, v.tips, destId]);
    const [atts] = await c.execute('SELECT COUNT(*) c FROM attractions WHERE destination_id=?', [destId]);
    if (atts[0].c === 0) {
      for (const a of v.attractions) {
        await c.execute('INSERT INTO attractions (destination_id, name, description) VALUES (?,?,?)', [destId, a, 'Pending Verification']);
      }
    }
    await c.execute(`INSERT INTO content_verification (entity_type, entity_id, source_name, source_url, field_name, verified_at, notes)
      VALUES (?,?,?,?,?,?,?)`,
      ['destination', destId, 'DNHDD Tourism (official)', v.source, 'core_fields', today, 'Batch 8 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
