const { pool } = require('./config/database');

const data = {
  'khardung-la': {
    short: 'One of the highest motorable passes in the world.',
    detail: 'Khardung La is a high mountain pass near Leh, often cited among the highest motorable roads in the world. It connects Leh to Nubra and Shyok valleys.',
    best: 'May to September',
    how: 'By road: from Leh (approx. 40 km) via Khardung La road. By air: Leh Airport (IXL). By rail: nearest Jammu/Udhampur. (Schedules: Pending Verification)',
    culture: 'Ladakhi Buddhist culture; high-altitude travel.',
    food: 'Thukpa, momos, butter tea.',
    tips: 'Acclimatise in Leh first; carry oxygen; check road status; avoid altitude sickness.',
    attractions: ['Khardung La Top','Views of Karakoram','Nubra Valley Access'],
    source: 'https://ladakhtourism.gov.in/'
  },
  'leh': {
    short: 'Capital of Ladakh with monasteries and high-altitude landscapes.',
    detail: 'Leh is the capital of Ladakh, known for Leh Palace, Shanti Stupa, monasteries and as a base for Nubra, Pangong and Tso Moriri.',
    best: 'May to September',
    how: 'By air: Kushok Bakula Rimpochee Airport (IXL) with flights from Delhi. By road: from Manali/Srinagar (seasonal). By rail: nearest Jammu. (Schedules: Pending Verification)',
    culture: 'Ladakhi Buddhist culture; festivals like Hemis.',
    food: 'Thukpa, skyu, butter tea.',
    tips: 'Acclimatise 1-2 days; carry warm clothing; check permits for restricted areas.',
    attractions: ['Leh Palace','Shanti Stupa','Hall of Fame'],
    source: 'https://ladakhtourism.gov.in/'
  },
  'nubra-valley': {
    short: 'High-altitude cold desert with dunes and double-humped camels.',
    detail: 'Nubra Valley is a high-altitude cold desert north of Leh, known for sand dunes, double-humped Bactrian camels, Diskit Monastery and Hunder.',
    best: 'May to September',
    how: 'By road: from Leh via Khardung La (approx. 120 km). By air: nearest Leh. By rail: nearest Jammu. (Schedules: Pending Verification)',
    culture: 'Ladakhi and Balti culture; monastery traditions.',
    food: 'Local Ladakhi fare; limited options.',
    tips: 'Permit required; carry warm clothing; book accommodation in advance.',
    attractions: ['Hunder Sand Dunes','Diskit Monastery','Bactrian Camel Ride'],
    source: 'https://ladakhtourism.gov.in/'
  },
  'pangong-lake': {
    short: 'High-altitude lake famous for colour-changing waters.',
    detail: 'Pangong Tso is a high-altitude endorheic lake extending into Tibet/China, famous for its colour-changing waters and as a filming location. It lies at ~4,350 m.',
    best: 'May to September',
    how: 'By road: from Leh (approx. 160 km) via Chang La. By air: nearest Leh. By rail: nearest Jammu. (Schedules: Pending Verification)',
    culture: 'Remote high-altitude region; limited settlements.',
    food: 'Basic local fare; carry snacks.',
    tips: 'Permit required; acclimatise; carry warm clothing; no overnight without booking.',
    attractions: ['Pangong Lake View','Chang La Pass','Spangmik Village'],
    source: 'https://ladakhtourism.gov.in/'
  },
  'tso-moriri': {
    short: 'High-altitude lake in Changthang with wildlife.',
    detail: 'Tso Moriri is a high-altitude lake in the Changthang region, known for birdlife and remote landscapes. It is part of a wetland conservation reserve.',
    best: 'May to September',
    how: 'By road: from Leh (approx. 220 km) via Chumathang. By air: nearest Leh. By rail: nearest Jammu. (Schedules: Pending Verification)',
    culture: 'Changpa nomadic culture.',
    food: 'Basic local fare; carry provisions.',
    tips: 'Permit required; remote—plan fuel/food; carry warm clothing.',
    attractions: ['Tso Moriri Lake','Korzok Monastery','Changthang Wildlife'],
    source: 'https://ladakhtourism.gov.in/'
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
      ['destination', destId, 'Ladakh Tourism (official)', v.source, 'core_fields', today, 'Batch 17 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
