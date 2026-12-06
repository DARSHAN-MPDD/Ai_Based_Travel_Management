const { pool } = require('./config/database');

const data = {
  'capitol-complex': {
    short: 'Le Corbusier-designed UNESCO World Heritage government complex.',
    detail: 'The Capitol Complex in Chandigarh is a UNESCO World Heritage Site designed by Le Corbusier, comprising the Secretariat, High Court and Legislative Assembly. It represents modernist architecture and urban planning.',
    best: 'October to March',
    how: 'By road: within Chandigarh city. By rail: Chandigarh railway station. By air: Chandigarh Airport (IXC). (Schedules: Pending Verification)',
    culture: 'Modern planned city culture; administrative hub.',
    food: 'Punjabi and North Indian cuisine; city restaurants.',
    tips: 'Guided tours available; carry ID; photography restrictions in some areas.',
    attractions: ['Secretariat','High Court','Legislative Assembly'],
    source: 'https://chandigarhtourism.gov.in/'
  },
  'rock-garden': {
    short: 'Sculpture garden built from industrial and urban waste.',
    detail: 'The Rock Garden of Chandigarh, created by Nek Chand, is a sculpture garden made from industrial and urban waste materials, featuring waterfalls, amphitheatres and thousands of sculptures.',
    best: 'October to March',
    how: 'By road: Sector 1, Chandigarh. By rail: Chandigarh station. By air: Chandigarh Airport. (Schedules: Pending Verification)',
    culture: 'Folk art and recycling heritage; tourist landmark.',
    food: 'Street food and cafes nearby.',
    tips: 'Wear comfortable shoes; avoid peak afternoon heat; photography allowed.',
    attractions: ['Sculpture Galleries','Waterfalls','Amphitheatre'],
    source: 'https://chandigarhtourism.gov.in/'
  },
  'rose-garden': {
    short: 'Asia\'s largest rose garden in Sector 16.',
    detail: 'Zakir Hussain Rose Garden in Sector 16 is Asia\'s largest rose garden, with thousands of rose varieties and medicinal plants. It hosts the annual Rose Festival.',
    best: 'February to March (Rose Festival)',
    how: 'By road: Sector 16, Chandigarh. By rail: Chandigarh station. By air: Chandigarh Airport. (Schedules: Pending Verification)',
    culture: 'Horticultural heritage; annual festival culture.',
    food: 'Cafes and restaurants nearby.',
    tips: 'Visit during Rose Festival; morning visits best; carry water.',
    attractions: ['Rose Varieties','Medicinal Garden','Rose Festival'],
    source: 'https://chandigarhtourism.gov.in/'
  },
  'sector-17-plaza': {
    short: 'Central commercial and shopping plaza of Chandigarh.',
    detail: 'Sector 17 Plaza is the central business and shopping district of Chandigarh, featuring pedestrian plazas, showrooms, eateries and the iconic fountain. It is a social hub.',
    best: 'October to March',
    how: 'By road: Sector 17, Chandigarh. By rail: Chandigarh station. By air: Chandigarh Airport. (Schedules: Pending Verification)',
    culture: 'Urban social and shopping culture.',
    food: 'Restaurants, cafes, street food.',
    tips: 'Evening visits popular; watch for traffic; parking limited.',
    attractions: ['Shopping Plaza','Fountain','Pedestrian Walkways'],
    source: 'https://chandigarhtourism.gov.in/'
  },
  'sukhna-lake': {
    short: 'Man-made lake and popular leisure spot at Shivalik foothills.',
    detail: 'Sukhna Lake is a man-made reservoir at the foothills of the Shivaliks, popular for boating, walking and birdwatching. It is a serene retreat within the city.',
    best: 'October to March',
    how: 'By road: Sector 1, Chandigarh. By rail: Chandigarh station. By air: Chandigarh Airport. (Schedules: Pending Verification)',
    culture: 'Leisure and outdoor culture; morning walkers.',
    food: 'Lakeside cafes and snacks.',
    tips: 'Boating available; avoid swimming; morning/evening best.',
    attractions: ['Boating','Walking Trail','Birdwatching'],
    source: 'https://chandigarhtourism.gov.in/'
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
      ['destination', destId, 'Chandigarh Tourism (official)', v.source, 'core_fields', today, 'Batch 6 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
