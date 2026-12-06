const { pool } = require('./config/database');

const data = {
  'agartala': {
    short: 'Capital of Tripura with Ujjayanta Palace.',
    detail: 'Agartala is the capital of Tripura, known for Ujjayanta Palace, Neermahal (nearby), and tribal culture. It is a gateway to the state.',
    best: 'October to March',
    how: 'By air: Maharaja Bir Bikram Airport (IXA). By rail: Agartala station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Tripuri and Bengali culture.',
    food: 'Tripuri cuisine, bamboo shoot, fish.',
    tips: 'Visit Ujjayanta Palace; carry cash; check security advisories.',
    attractions: ['Ujjayanta Palace','Heritage Park','Tripura State Museum'],
    source: 'https://tourism.tripura.gov.in/'
  },
  'jampui-hills': {
    short: 'Hill range known for orange orchards and views.',
    detail: 'Jampui Hills is a hill range in North Tripura, known for orange orchards, Lushai tribal villages and panoramic views.',
    best: 'November (orange season); October to March',
    how: 'By road: from Agartala (approx. 200 km). By air: nearest Agartala. (Schedules: Pending Verification)',
    culture: 'Mizo/Lushai tribal culture.',
    food: 'Local tribal cuisine; carry snacks.',
    tips: 'Carry warm clothing; check road conditions; book accommodation early.',
    attractions: ['Orange Orchards','Viewpoints','Tribal Villages'],
    source: 'https://tourism.tripura.gov.in/'
  },
  'neermahal': {
    short: 'Water palace on Rudrasagar Lake.',
    detail: 'Neermahal is a water palace on Rudrasagar Lake, built by the Tripura royals. It is a unique lake palace in eastern India.',
    best: 'October to March',
    how: 'By road: from Agartala (approx. 55 km). By rail: nearest Agartala. By air: Agartala. (Schedules: Pending Verification)',
    culture: 'Royal heritage.',
    food: 'Local fare; carry snacks.',
    tips: 'Boat ride to palace; carry water; visit early.',
    attractions: ['Neermahal Palace','Rudrasagar Lake','Boat Ride'],
    source: 'https://tourism.tripura.gov.in/'
  },
  'udaipur': {
    short: 'Temple town with Tripura Sundari Temple.',
    detail: 'Udaipur (Tripura) is a temple town known for the Tripura Sundari Temple, one of the 51 Shakti Peethas, and Gomati river.',
    best: 'October to March',
    how: 'By road: from Agartala (approx. 55 km). By rail: Udaipur (Tripura) station. By air: Agartala. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage.',
    food: 'Local meals; prasad.',
    tips: 'Dress modestly; carry water; visit early.',
    attractions: ['Tripura Sundari Temple','Gomati River','Matabari'],
    source: 'https://tourism.tripura.gov.in/'
  },
  'unakoti': {
    short: 'Rock-cut Shiva sculptures in forest.',
    detail: 'Unakoti is an archaeological site with massive rock-cut Shiva sculptures and carvings in a forested hillside, associated with Shaiva pilgrimage.',
    best: 'October to March',
    how: 'By road: from Agartala (approx. 180 km). By rail: nearest Kumarghat. By air: Agartala. (Schedules: Pending Verification)',
    culture: 'Shaiva heritage.',
    food: 'Carry snacks; limited facilities.',
    tips: 'Carry water; wear sturdy shoes; hire guide.',
    attractions: ['Rock-cut Sculptures','Unakotiswara Kal Bhairava','Forest Trail'],
    source: 'https://tourism.tripura.gov.in/'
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
      ['destination', destId, 'Tripura Tourism (official)', v.source, 'core_fields', today, 'Batch 32 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
