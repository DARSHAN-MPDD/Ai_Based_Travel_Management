const { pool } = require('./config/database');

const data = {
  'betla-national-park': {
    short: 'Wildlife sanctuary in Palamu with tigers and elephants.',
    detail: 'Betla National Park in Palamu district is part of Palamu Tiger Reserve, known for tigers, elephants, deer and sal forests. It offers jeep safaris and nature trails.',
    best: 'November to April',
    how: 'By road: from Daltonganj (approx. 25 km). By rail: nearest Daltonganj. By air: nearest Ranchi. (Schedules: Pending Verification)',
    culture: 'Tribal communities in buffer zones.',
    food: 'Local tribal cuisine; carry snacks.',
    tips: 'Book safari in advance; carry binoculars; avoid monsoon.',
    attractions: ['Jeep Safari','Palamu Fort (ruins)','Wildlife Spotting'],
    source: 'https://tourism.jharkhand.gov.in/'
  },
  'deoghar': {
    short: 'Pilgrimage city with Baidyanath Jyotirlinga temple.',
    detail: 'Deoghar is a major pilgrimage city, home to the Baidyanath Temple, one of the twelve Jyotirlingas. It hosts the Shravani Mela in monsoon.',
    best: 'October to March; July-August (Shravani Mela)',
    how: 'By rail: Deoghar/Jasidih junction. By air: nearest Patna/Ranchi. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage traditions.',
    food: 'Prasad, local vegetarian meals.',
    tips: 'Book accommodation during Mela; dress modestly; carry ID.',
    attractions: ['Baidyanath Temple','Nandan Pahar','Tapovan'],
    source: 'https://tourism.jharkhand.gov.in/'
  },
  'netarhat': {
    short: 'Hill station known as "Queen of Chotanagpur".',
    detail: 'Netarhat is a hill station in Latehar district, known for sunrise/sunset points, pine forests and cool climate. It is called the Queen of Chotanagpur.',
    best: 'October to March',
    how: 'By road: from Ranchi (approx. 150 km). By rail: nearest Latehar. By air: nearest Ranchi. (Schedules: Pending Verification)',
    culture: 'Tribal and hill station culture.',
    food: 'Local cuisine; limited options.',
    tips: 'Carry warm clothing; limited facilities; plan fuel.',
    attractions: ['Sunrise Point','Sunset Point','Pine Forests'],
    source: 'https://tourism.jharkhand.gov.in/'
  },
  'patratu-valley': {
    short: 'Scenic valley with dam and winding roads.',
    detail: 'Patratu Valley near Ranchi is known for the Patratu Dam, winding ghat roads and scenic views. It is a popular day-trip and picnic spot.',
    best: 'October to March',
    how: 'By road: from Ranchi (approx. 40 km). By rail: nearest Ranchi. By air: Ranchi Airport. (Schedules: Pending Verification)',
    culture: 'Leisure and picnic culture.',
    food: 'Dhabas and local snacks.',
    tips: 'Drive carefully on ghats; avoid monsoon; carry water.',
    attractions: ['Patratu Dam','Valley Viewpoint','Boating'],
    source: 'https://tourism.jharkhand.gov.in/'
  },
  'ranchi': {
    short: 'Capital of Jharkhand with waterfalls and hills.',
    detail: 'Ranchi is the capital of Jharkhand, known for waterfalls (Dassam, Hundru), Rock Garden, and as a gateway to tribal regions. It has a pleasant climate.',
    best: 'October to March',
    how: 'By air: Birsa Munda Airport (IXR). By rail: Ranchi Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Tribal and urban mix; festivals.',
    food: 'Litti chokha, thekua, local cuisine.',
    tips: 'Visit waterfalls early; carry cash; check road conditions in monsoon.',
    attractions: ['Dassam Falls','Hundru Falls','Rock Garden'],
    source: 'https://tourism.jharkhand.gov.in/'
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
      ['destination', destId, 'Jharkhand Tourism (official)', v.source, 'core_fields', today, 'Batch 15 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
