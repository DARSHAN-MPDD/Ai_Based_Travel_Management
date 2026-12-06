const { pool } = require('./config/database');

const data = {
  'dehradun': {
    short: 'Capital of Uttarakhand with valleys and institutions.',
    detail: 'Dehradun is the capital of Uttarakhand, known for Doon Valley, Robber\'s Cave, Sahastradhara and educational institutions.',
    best: 'March to June; September to November',
    how: 'By air: Jolly Grant Airport (DED). By rail: Dehradun station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Hill city with Garhwali culture.',
    food: 'Garhwali cuisine, street food.',
    tips: 'Carry light woolens; check weather; book in advance.',
    attractions: ['Robber\'s Cave','Sahastradhara','Forest Research Institute'],
    source: 'https://uttarakhandtourism.gov.in/'
  },
  'haridwar': {
    short: 'Holy city on the Ganges with Ganga Aarti.',
    detail: 'Haridwar is a holy city where the Ganges enters the plains, known for Har Ki Pauri, Ganga Aarti and Kumbh Mela.',
    best: 'October to March; Kumbh (every 12 years)',
    how: 'By air: nearest Dehradun (DED). By rail: Haridwar Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage; Ganga worship.',
    food: 'Prasad, street food, lassi.',
    tips: 'Attend evening aarti; dress modestly; carry water.',
    attractions: ['Har Ki Pauri','Mansa Devi Temple','Chandi Devi Temple'],
    source: 'https://uttarakhandtourism.gov.in/'
  },
  'mussoorie': {
    short: 'Queen of Hills with Mall Road and views.',
    detail: 'Mussoorie is a hill station known as Queen of the Hills, with Mall Road, Kempty Falls, Gun Hill and Himalayan views.',
    best: 'March to June; September to November',
    how: 'By road: from Dehradun (approx. 35 km). By rail: nearest Dehradun. By air: Dehradun (DED). (Schedules: Pending Verification)',
    culture: 'Colonial hill station.',
    food: 'Street food, Maggi, local cuisine.',
    tips: 'Carry warm clothing; check road conditions; avoid peak weekends.',
    attractions: ['Mall Road','Kempty Falls','Gun Hill'],
    source: 'https://uttarakhandtourism.gov.in/'
  },
  'nainital': {
    short: 'Lake district with Naini Lake and viewpoints.',
    detail: 'Nainital is a hill station known for Naini Lake, Naina Devi Temple, Snow View Point and Mall Road.',
    best: 'March to June; September to November',
    how: 'By road: from Delhi (approx. 300 km). By rail: nearest Kathgodam. By air: Pantnagar. (Schedules: Pending Verification)',
    culture: 'Hill station and lake culture.',
    food: 'Street food, local cuisine.',
    tips: 'Carry warm clothing; book boats; check weather.',
    attractions: ['Naini Lake','Snow View Point','Naina Devi Temple'],
    source: 'https://uttarakhandtourism.gov.in/'
  },
  'rishikesh': {
    short: 'Yoga capital and Ganges adventure hub.',
    detail: 'Rishikesh is known as the Yoga Capital, with Laxman Jhula, Ram Jhula, Ganga Aarti and adventure sports (rafting, bungee).',
    best: 'September to November; March to May',
    how: 'By road: from Delhi (approx. 240 km). By rail: Rishikesh/Haridwar. By air: Dehradun (DED). (Schedules: Pending Verification)',
    culture: 'Yoga, ashrams and adventure.',
    food: 'Vegetarian ashram food, street food.',
    tips: 'Book rafting in advance; dress modestly; carry water.',
    attractions: ['Laxman Jhula','Ganga Aarti','White-water Rafting'],
    source: 'https://uttarakhandtourism.gov.in/'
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
      ['destination', destId, 'Uttarakhand Tourism (official)', v.source, 'core_fields', today, 'Batch 34 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
