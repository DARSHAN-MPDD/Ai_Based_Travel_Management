const { pool } = require('./config/database');

const data = {
  'aizawl': {
    short: 'Capital of Mizoram with hill views and markets.',
    detail: 'Aizawl is the capital of Mizoram, known for its hilltop setting, Bara Bazar, Mizoram State Museum and scenic views.',
    best: 'October to March',
    how: 'By air: Lengpui Airport (AJL). By road: from Silchar/Guwahati. By rail: nearest Silchar. (Schedules: Pending Verification)',
    culture: 'Mizo culture; festivals like Chapchar Kut.',
    food: 'Mizo cuisine, bamboo shoot, smoked meat.',
    tips: 'Carry warm clothing; check road conditions; respect local customs.',
    attractions: ['Bara Bazar','Mizoram State Museum','Durtlang Hills'],
    source: 'https://tourism.mizoram.gov.in/'
  },
  'champhai': {
    short: 'Border town with vineyards and valley views.',
    detail: 'Champhai is a border town near Myanmar, known for vineyards, Rih Dil lake (in Myanmar, viewed from here) and valley views.',
    best: 'October to March',
    how: 'By road: from Aizawl (approx. 200 km). By air: nearest Lengpui. (Schedules: Pending Verification)',
    culture: 'Mizo and border trade culture.',
    food: 'Local Mizo fare.',
    tips: 'Carry ID for border area; check road conditions; limited facilities.',
    attractions: ['Vineyards','Rih Dil Viewpoint','Murlen National Park (nearby)'],
    source: 'https://tourism.mizoram.gov.in/'
  },
  'lunglei': {
    short: 'Second largest town with scenic hills.',
    detail: 'Lunglei is the second largest town in Mizoram, known for scenic hills, Khawnglung wildlife sanctuary and a relaxed atmosphere.',
    best: 'October to March',
    how: 'By road: from Aizawl (approx. 170 km). By air: nearest Lengpui. (Schedules: Pending Verification)',
    culture: 'Mizo hill culture.',
    food: 'Local Mizo cuisine.',
    tips: 'Carry warm clothing; limited facilities; check road conditions.',
    attractions: ['Khawnglung Wildlife Sanctuary','Hill Views','Local Markets'],
    source: 'https://tourism.mizoram.gov.in/'
  },
  'reiek': {
    short: 'Hill near Aizawl with trekking and heritage village.',
    detail: 'Reiek is a hill near Aizawl known for trekking, Reiek Heritage Village (showcasing Mizo traditional houses) and panoramic views.',
    best: 'October to March',
    how: 'By road: from Aizawl (approx. 30 km). By air: Lengpui Airport. (Schedules: Pending Verification)',
    culture: 'Mizo heritage village.',
    food: 'Local snacks; carry water.',
    tips: 'Trek carefully; carry warm clothing; check weather.',
    attractions: ['Reiek Heritage Village','Trekking Trail','Viewpoint'],
    source: 'https://tourism.mizoram.gov.in/'
  },
  'serchhip': {
    short: 'Town known for Vantawng Falls and high literacy.',
    detail: 'Serchhip is known for Vantawng Falls (highest in Mizoram), Thenzawl and high literacy. It is a scenic town.',
    best: 'October to March',
    how: 'By road: from Aizawl (approx. 110 km). By air: nearest Lengpui. (Schedules: Pending Verification)',
    culture: 'Mizo culture.',
    food: 'Local Mizo fare.',
    tips: 'Visit Vantawng Falls; carry cash; check road conditions.',
    attractions: ['Vantawng Falls','Thenzawl','Chhingpuii Thlan'],
    source: 'https://tourism.mizoram.gov.in/'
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
      ['destination', destId, 'Mizoram Tourism (official)', v.source, 'core_fields', today, 'Batch 23 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
