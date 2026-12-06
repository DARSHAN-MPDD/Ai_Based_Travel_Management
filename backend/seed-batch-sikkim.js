const { pool } = require('./config/database');

const data = {
  'gangtok': {
    short: 'Capital of Sikkim with monasteries and views of Kanchenjunga.',
    detail: 'Gangtok is the capital of Sikkim, known for MG Marg, Rumtek Monastery, Enchey Monastery and views of Kanchenjunga.',
    best: 'March to June; September to November',
    how: 'By road: from Siliguri (approx. 115 km). By air: Pakyong Airport (PYG) or Bagdogra. By rail: nearest NJP. (Schedules: Pending Verification)',
    culture: 'Sikkimese Buddhist culture.',
    food: 'Momos, thukpa, Sikkimese cuisine.',
    tips: 'Carry warm clothing; check permits for restricted areas; book in advance in peak season.',
    attractions: ['MG Marg','Rumtek Monastery','Enchey Monastery'],
    source: 'https://sikkimtourism.gov.in/'
  },
  'lachung': {
    short: 'Mountain village and gateway to Yumthang Valley.',
    detail: 'Lachung is a mountain village in North Sikkim, gateway to Yumthang Valley (Valley of Flowers) and Zero Point.',
    best: 'April to June; September to November',
    how: 'By road: from Gangtok (approx. 110 km) via Chungthang. Permit required. By air: nearest Bagdogra/Pakyong. (Schedules: Pending Verification)',
    culture: 'Lepcha and Bhutia culture.',
    food: 'Local Sikkimese fare; carry snacks.',
    tips: 'Permit required; carry warm clothing; check road conditions.',
    attractions: ['Yumthang Valley','Zero Point','Lachung Monastery'],
    source: 'https://sikkimtourism.gov.in/'
  },
  'namchi': {
    short: 'Hill town with Char Dham and giant statues.',
    detail: 'Namchi is known for the Char Dham complex, giant statues of Guru Padmasambhava and Shiva, and views of the Himalayas.',
    best: 'March to June; September to November',
    how: 'By road: from Gangtok (approx. 90 km) or Siliguri. By air: nearest Bagdogra/Pakyong. (Schedules: Pending Verification)',
    culture: 'Buddhist and Hindu pilgrimage.',
    food: 'Local cuisine; carry snacks.',
    tips: 'Carry warm clothing; check weather; book in advance.',
    attractions: ['Char Dham','Samdruptse Hill','Temi Tea Garden (nearby)'],
    source: 'https://sikkimtourism.gov.in/'
  },
  'pelling': {
    short: 'Town with views of Kanchenjunga and Pemayangtse Monastery.',
    detail: 'Pelling is a hill town known for views of Kanchenjunga, Pemayangtse Monastery, Rabdentse ruins and skywalk.',
    best: 'March to June; September to November',
    how: 'By road: from Gangtok (approx. 130 km) or Siliguri. By air: nearest Bagdogra/Pakyong. (Schedules: Pending Verification)',
    culture: 'Buddhist heritage.',
    food: 'Local Sikkimese fare.',
    tips: 'Carry warm clothing; check weather; book in advance.',
    attractions: ['Pemayangtse Monastery','Rabdentse Ruins','Skywalk'],
    source: 'https://sikkimtourism.gov.in/'
  },
  'yuksom': {
    short: 'First capital of Sikkim and trekking base.',
    detail: 'Yuksom is the first capital of Sikkim and base for Dzongri/Goecha La treks. It has Dubdi Monastery and coronation throne.',
    best: 'March to June; September to November',
    how: 'By road: from Pelling/Gangtok. By air: nearest Bagdogra/Pakyong. (Schedules: Pending Verification)',
    culture: 'Historic Sikkimese capital; Buddhist heritage.',
    food: 'Local fare; carry snacks.',
    tips: 'Book trek guides; carry warm clothing; check permits.',
    attractions: ['Dubdi Monastery','Coronation Throne','Dzongri Trek (base)'],
    source: 'https://sikkimtourism.gov.in/'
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
      ['destination', destId, 'Sikkim Tourism (official)', v.source, 'core_fields', today, 'Batch 29 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
