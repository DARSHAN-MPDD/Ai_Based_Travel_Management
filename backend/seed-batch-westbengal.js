const { pool } = require('./config/database');

const data = {
  'darjeeling': {
    short: 'Hill station with tea gardens and Kanchenjunga views.',
    detail: 'Darjeeling is a hill station known for tea gardens, the Darjeeling Himalayan Railway (toy train), Tiger Hill sunrise and Kanchenjunga views.',
    best: 'March to May; September to November',
    how: 'By road: from Siliguri (approx. 70 km). By rail: Darjeeling Himalayan Railway from NJP. By air: Bagdogra. (Schedules: Pending Verification)',
    culture: 'Gorkha/Nepali culture; tea heritage.',
    food: 'Momos, thukpa, Darjeeling tea.',
    tips: 'Book toy train in advance; carry warm clothing; check weather.',
    attractions: ['Tiger Hill','Darjeeling Himalayan Railway','Tea Gardens'],
    source: 'https://wbtourism.gov.in/'
  },
  'kolkata': {
    short: 'Cultural capital with Victoria Memorial and Howrah Bridge.',
    detail: 'Kolkata is the capital of West Bengal, known for Victoria Memorial, Howrah Bridge, Dakshineswar Temple and Durga Puja.',
    best: 'October to March',
    how: 'By air: Netaji Subhas Chandra Bose International Airport (CCU). By rail: Howrah/Sealdah. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Bengali culture; literature and arts.',
    food: 'Rosogolla, mishti doi, Kolkata biryani, street food.',
    tips: 'Use metro; avoid monsoon flooding; carry water.',
    attractions: ['Victoria Memorial','Howrah Bridge','Dakshineswar Temple'],
    source: 'https://wbtourism.gov.in/'
  },
  'shantiniketan': {
    short: 'Tagore\'s abode of peace and Visva-Bharati.',
    detail: 'Shantiniketan is known for Visva-Bharati University founded by Rabindranath Tagore, and the Poush Mela festival.',
    best: 'October to March (Poush Mela in Dec)',
    how: 'By road: from Kolkata (approx. 165 km). By rail: Bolpur-Shantiniketan station. By air: nearest Kolkata. (Schedules: Pending Verification)',
    culture: 'Tagore heritage; arts and education.',
    food: 'Bengali cuisine; local sweets.',
    tips: 'Visit university campus; book in advance during festival; carry water.',
    attractions: ['Visva-Bharati','Upasana Griha','Poush Mela'],
    source: 'https://wbtourism.gov.in/'
  },
  'siliguri': {
    short: 'Gateway to Northeast and hill stations.',
    detail: 'Siliguri is a major city in North Bengal, gateway to Darjeeling, Sikkim and Northeast, with markets and tea gardens.',
    best: 'October to March',
    how: 'By air: Bagdogra Airport (IXB). By rail: NJP/Siliguri stations. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Trade and transit hub; diverse communities.',
    food: 'Bengali and Nepali cuisine.',
    tips: 'Use as base for hills; carry water; check traffic.',
    attractions: ['ISKCON Temple','Salugara Monastery','Markets'],
    source: 'https://wbtourism.gov.in/'
  },
  'sundarbans': {
    short: 'Mangrove forest and Royal Bengal Tiger habitat.',
    detail: 'The Sundarbans is the world\'s largest mangrove forest and a UNESCO World Heritage Site, home to the Royal Bengal Tiger and rich biodiversity.',
    best: 'October to March',
    how: 'By road/boat: from Kolkata to Godkhali/Canning. By rail: nearest Canning. By air: Kolkata. (Schedules: Pending Verification)',
    culture: 'Mangrove and tiger conservation; fishing communities.',
    food: 'Local Bengali fare; carry snacks.',
    tips: 'Book guided boat safari; carry binoculars; follow forest rules.',
    attractions: ['Tiger Reserve','Boat Safari','Mangrove Forest'],
    source: 'https://wbtourism.gov.in/'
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
      ['destination', destId, 'West Bengal Tourism (official)', v.source, 'core_fields', today, 'Batch 35 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
