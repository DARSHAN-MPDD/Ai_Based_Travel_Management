const { pool } = require('./config/database');

const data = {
  'bhadrachalam': {
    short: 'Pilgrimage town on Godavari with Rama temple.',
    detail: 'Bhadrachalam is a pilgrimage town on the Godavari, known for the Sri Sita Ramachandraswamy Temple and Godavari riverfront.',
    best: 'October to March',
    how: 'By road: from Hyderabad (approx. 300 km). By rail: Bhadrachalam Road station. By air: nearest Hyderabad. (Schedules: Pending Verification)',
    culture: 'Rama devotion; tribal culture nearby.',
    food: 'Local Telugu meals.',
    tips: 'Dress modestly; carry water; check river levels in monsoon.',
    attractions: ['Sri Sita Ramachandraswamy Temple','Godavari Riverfront','Parnasala (nearby)'],
    source: 'https://tourism.telangana.gov.in/'
  },
  'hyderabad': {
    short: 'City of Pearls with Charminar and biryani.',
    detail: 'Hyderabad is known for Charminar, Golconda Fort, Hussain Sagar, biryani and IT hub HITEC City.',
    best: 'October to March',
    how: 'By air: Rajiv Gandhi International Airport (HYD). By rail: Hyderabad/Secunderabad stations. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Nizam heritage; Deccani culture.',
    food: 'Hyderabadi biryani, haleem, Irani chai.',
    tips: 'Avoid peak summer; use metro; carry water.',
    attractions: ['Charminar','Golconda Fort','Hussain Sagar'],
    source: 'https://tourism.telangana.gov.in/'
  },
  'nagarjuna-sagar': {
    short: 'Dam and Buddhist site on Krishna River.',
    detail: 'Nagarjuna Sagar is a major dam on the Krishna River and a Buddhist heritage site with Nagarjunakonda island museum.',
    best: 'October to March',
    how: 'By road: from Hyderabad (approx. 150 km). By rail: nearest Macherla. By air: Hyderabad. (Schedules: Pending Verification)',
    culture: 'Buddhist heritage; dam engineering.',
    food: 'Local Telugu meals; carry snacks.',
    tips: 'Check boat to Nagarjunakonda; carry water; avoid summer.',
    attractions: ['Nagarjuna Sagar Dam','Nagarjunakonda Museum','Ethipothala Falls (nearby)'],
    source: 'https://tourism.telangana.gov.in/'
  },
  'ramoji-film-city': {
    short: 'World\'s largest film studio complex.',
    detail: 'Ramoji Film City is the world\'s largest integrated film studio complex near Hyderabad, offering tours, sets and entertainment.',
    best: 'October to March',
    how: 'By road: from Hyderabad (approx. 30 km). By rail: nearest Hyderabad. By air: Hyderabad. (Schedules: Pending Verification)',
    culture: 'Film and entertainment tourism.',
    food: 'Multiple restaurants on site.',
    tips: 'Book tickets online; full-day visit; carry water.',
    attractions: ['Film Sets','Theme Parks','Gardens'],
    source: 'https://tourism.telangana.gov.in/'
  },
  'warangal': {
    short: 'Historic city with Kakatiya forts and temples.',
    detail: 'Warangal is known for the Warangal Fort, Thousand Pillar Temple and Kakatiya heritage. It is a UNESCO tentative site.',
    best: 'October to March',
    how: 'By road: from Hyderabad (approx. 145 km). By rail: Warangal station. By air: Hyderabad. (Schedules: Pending Verification)',
    culture: 'Kakatiya dynasty heritage.',
    food: 'Local Telugu cuisine.',
    tips: 'Hire guide; carry water; visit early.',
    attractions: ['Warangal Fort','Thousand Pillar Temple','Ramappa Temple (nearby)'],
    source: 'https://tourism.telangana.gov.in/'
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
      ['destination', destId, 'Telangana Tourism (official)', v.source, 'core_fields', today, 'Batch 31 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
