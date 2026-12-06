const { pool } = require('./config/database');

const data = {
  'dalhousie': {
    short: 'Colonial hill station with pine forests and valley views.',
    detail: 'Dalhousie is a colonial-era hill station in Chamba district, known for pine forests, Victorian architecture and views of the Dhauladhar range. It is a gateway to Khajjiar.',
    best: 'March to June; December to February (snow)',
    how: 'By road: from Pathankot (approx. 80 km). By rail: nearest Pathankot. By air: nearest Gaggal (Dharamshala)/Amritsar. (Schedules: Pending Verification)',
    culture: 'Colonial heritage; Pahari culture.',
    food: 'Himachali dishes, trout, street food.',
    tips: 'Carry warm clothing; combine with Khajjiar; check snow road conditions.',
    attractions: ['Khajjiar (nearby)','St. John\'s Church','Panchpula'],
    source: 'https://himachaltourism.gov.in/'
  },
  'dharamshala': {
    short: 'Home of the Dalai Lama and Tibetan culture.',
    detail: 'Dharamshala (and McLeod Ganj) is the seat of the Dalai Lama and Tibetan government-in-exile, known for monasteries, trekking (Triund) and Himalayan views.',
    best: 'March to June; September to November',
    how: 'By road: from Pathankot (approx. 90 km). By rail: nearest Pathankot. By air: Gaggal Airport (DHM). (Schedules: Pending Verification)',
    culture: 'Tibetan Buddhist culture; Himachali traditions.',
    food: 'Tibetan (momos, thukpa), Himachali dishes.',
    tips: 'Acclimatise; carry warm clothing; book Triund trek guide.',
    attractions: ['McLeod Ganj','Triund Trek','Namgyal Monastery'],
    source: 'https://himachaltourism.gov.in/'
  },
  'kullu': {
    short: 'Valley town on Beas River with Dussehra festival.',
    detail: 'Kullu is a valley town on the Beas River, known for the Kullu Dussehra festival, temples and as a base for Manali and adventure activities.',
    best: 'March to June; September to November',
    how: 'By road: from Chandigarh (approx. 250 km) via NH3. By rail: nearest Joginder Nagar. By air: Bhuntar Airport (KUU). (Schedules: Pending Verification)',
    culture: 'Himachali Pahari culture; Dussehra traditions.',
    food: 'Siddu, trout, local cuisine.',
    tips: 'Check road conditions; carry cash; book during festival.',
    attractions: ['Raghunath Temple','Kullu Dussehra','Great Himalayan National Park (nearby)'],
    source: 'https://himachaltourism.gov.in/'
  },
  'manali': {
    short: 'Popular hill station with adventure sports and Solang Valley.',
    detail: 'Manali is a popular hill station in Kullu Valley, known for Solang Valley (adventure sports), Rohtang Pass, Hadimba Temple and Old Manali. It is a hub for trekking and skiing.',
    best: 'March to June; December to February (snow)',
    how: 'By road: from Delhi (approx. 550 km) via NH3. By rail: nearest Joginder Nagar. By air: Bhuntar Airport (KUU). (Schedules: Pending Verification)',
    culture: 'Himachali and Tibetan-influenced; backpacker culture.',
    food: 'Himachali, Tibetan, continental.',
    tips: 'Rohtang permit required; carry warm clothing; book in advance in peak season.',
    attractions: ['Solang Valley','Hadimba Temple','Rohtang Pass'],
    source: 'https://himachaltourism.gov.in/'
  },
  'shimla': {
    short: 'Colonial capital of Himachal Pradesh with Mall Road.',
    detail: 'Shimla is the capital of Himachal Pradesh, a colonial hill station known for the Mall Road, Ridge, Christ Church, toy train (Kalka-Shimla) and Jakhu Temple.',
    best: 'March to June; December to February (snow)',
    how: 'By road: from Chandigarh (approx. 115 km). By rail: Kalka-Shimla toy train. By air: nearest Jubbarhatti/Chandigarh. (Schedules: Pending Verification)',
    culture: 'Colonial heritage; Himachali culture.',
    food: 'Himachali dishes, street food on Mall Road.',
    tips: 'Walk Mall Road; carry warm clothing in winter; book toy train in advance.',
    attractions: ['The Ridge','Mall Road','Jakhu Temple'],
    source: 'https://himachaltourism.gov.in/'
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
      ['destination', destId, 'Himachal Tourism (official)', v.source, 'core_fields', today, 'Batch 13 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
