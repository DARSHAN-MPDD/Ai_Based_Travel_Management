const { pool } = require('./config/database');

const data = {
  'dimapur': {
    short: 'Commercial hub with Kachari ruins.',
    detail: 'Dimapur is the commercial hub of Nagaland, known for Kachari Ruins, Rangapahar Reserve Forest and as the main entry point to the state.',
    best: 'October to March',
    how: 'By air: Dimapur Airport (DMU). By rail: Dimapur railway station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Multi-tribal commercial centre.',
    food: 'Naga cuisine, smoked pork, bamboo shoot.',
    tips: 'Carry ID; check security advisories; book accommodation in advance.',
    attractions: ['Kachari Ruins','Rangapahar Reserve','Dimapur Market'],
    source: 'https://tourism.nagaland.gov.in/'
  },
  'dzukou-valley': {
    short: 'High-altitude valley with seasonal flowers.',
    detail: 'Dzukou Valley is a high-altitude valley on the Nagaland-Manipur border, known for seasonal flowers (Dzukou lily), trekking and pristine landscapes.',
    best: 'June to September (flowers); October to May',
    how: 'By trek: from Viswema/Zakhama (near Kohima). By road: to trailheads from Kohima. (Schedules: Pending Verification)',
    culture: 'Trekking and eco-tourism.',
    food: 'Carry provisions; basic local fare.',
    tips: 'Strenuous trek; carry warm clothing; check weather; hire guide.',
    attractions: ['Dzukou Valley Trek','Seasonal Flowers','Camping'],
    source: 'https://tourism.nagaland.gov.in/'
  },
  'kohima': {
    short: 'Capital of Nagaland with war cemetery and Hornbill Festival.',
    detail: 'Kohima is the capital of Nagaland, known for the WWII War Cemetery, Kisama Heritage Village (Hornbill Festival) and Naga heritage.',
    best: 'October to March (Hornbill Festival in December)',
    how: 'By road: from Dimapur (approx. 75 km). By air: nearest Dimapur. By rail: nearest Dimapur. (Schedules: Pending Verification)',
    culture: 'Naga tribal heritage; Hornbill Festival.',
    food: 'Naga cuisine; smoked meat; rice beer.',
    tips: 'Book during Hornbill Festival; carry warm clothing; check road conditions.',
    attractions: ['War Cemetery','Kisama Heritage Village','Japfu Peak (nearby)'],
    source: 'https://tourism.nagaland.gov.in/'
  },
  'mokokchung': {
    short: 'Cultural centre of Ao Naga tribe.',
    detail: 'Mokokchung is a town in Nagaland known as the cultural centre of the Ao Naga tribe, with festivals and scenic hills.',
    best: 'October to March',
    how: 'By road: from Dimapur/Kohima. By air: nearest Dimapur. (Schedules: Pending Verification)',
    culture: 'Ao Naga traditions and festivals.',
    food: 'Naga cuisine.',
    tips: 'Carry warm clothing; check road conditions; respect customs.',
    attractions: ['Ao Villages','Festivals','Hill Views'],
    source: 'https://tourism.nagaland.gov.in/'
  },
  'mon': {
    short: 'Land of Konyak tribe with longhouses.',
    detail: 'Mon is a district in Nagaland known for the Konyak tribe, their longhouses, facial tattoos and headhunting heritage (historical).',
    best: 'October to March',
    how: 'By road: from Dimapur (long drive) via Mokokchung. By air: nearest Dibrugarh/Dimapur. (Schedules: Pending Verification)',
    culture: 'Konyak tribal culture.',
    food: 'Naga cuisine; limited options.',
    tips: 'Remote; carry cash and essentials; check security; hire guide.',
    attractions: ['Konyak Villages','Longhouses','Shangnyu Village'],
    source: 'https://tourism.nagaland.gov.in/'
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
      ['destination', destId, 'Nagaland Tourism (official)', v.source, 'core_fields', today, 'Batch 24 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
