const { pool } = require('./config/database');

const data = {
  'kurukshetra': {
    short: 'Land of the Mahabharata battle and pilgrimage sites.',
    detail: 'Kurukshetra is a historic city associated with the Mahabharata war, featuring Brahma Sarovar, Jyotisar (Gitopadesh site) and various temples. It is a major pilgrimage destination.',
    best: 'October to March',
    how: 'By road: from Delhi/Chandigarh via NH. By rail: Kurukshetra Junction. By air: nearest Chandigarh/Delhi. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage and Vedic heritage.',
    food: 'Haryanvi and Punjabi cuisine.',
    tips: 'Visit during Gita Jayanti; carry water; dress modestly.',
    attractions: ['Brahma Sarovar','Jyotisar','Sheikh Chilli Tomb'],
    source: 'https://haryanatourism.gov.in/'
  },
  'morni-hills': {
    short: 'Only hill station of Haryana with lakes and trekking.',
    detail: 'Morni Hills is the only hill station in Haryana, known for Tikkar Taal lakes, trekking trails and scenic views. It offers a quick getaway from Chandigarh.',
    best: 'October to March',
    how: 'By road: from Chandigarh (approx. 45 km). By rail: nearest Chandigarh. By air: Chandigarh Airport. (Schedules: Pending Verification)',
    culture: 'Hill station leisure culture.',
    food: 'Local dhaba fare.',
    tips: 'Carry warm clothing; limited facilities; check road conditions.',
    attractions: ['Tikkar Taal','Trekking Trails','View Points'],
    source: 'https://haryanatourism.gov.in/'
  },
  'pinjore-gardens': {
    short: 'Historic Mughal garden complex near Chandigarh.',
    detail: 'Pinjore Gardens (Yadavindra Gardens) is a 17th-century Mughal-style garden complex near Chandigarh, with terraced gardens, fountains and a mini zoo.',
    best: 'October to March',
    how: 'By road: from Chandigarh (approx. 22 km) via NH. By rail: nearest Kalka/Chandigarh. By air: Chandigarh Airport. (Schedules: Pending Verification)',
    culture: 'Mughal garden heritage.',
    food: 'Cafes and dhabas nearby.',
    tips: 'Visit in evening; carry water; photography allowed.',
    attractions: ['Terraced Gardens','Fountains','Mini Zoo'],
    source: 'https://haryanatourism.gov.in/'
  },
  'sultanpur-national-park': {
    short: 'Bird sanctuary near Gurugram with migratory birds.',
    detail: 'Sultanpur National Park is a bird sanctuary near Gurugram, attracting migratory birds in winter. It features watchtowers and nature trails.',
    best: 'October to March (migratory season)',
    how: 'By road: from Gurugram (approx. 15 km). By rail: nearest Gurugram. By air: Delhi IGI. (Schedules: Pending Verification)',
    culture: 'Conservation and birdwatching culture.',
    food: 'Limited; carry snacks.',
    tips: 'Carry binoculars; early morning best; check park timings.',
    attractions: ['Birdwatching','Watchtowers','Nature Trails'],
    source: 'https://haryanatourism.gov.in/'
  },
  'surajkund': {
    short: 'Ancient reservoir and venue of Surajkund Mela.',
    detail: 'Surajkund is an ancient 10th-century reservoir and the venue of the annual Surajkund International Crafts Mela, showcasing crafts and culture from across India and abroad.',
    best: 'February (Mela) / October to March',
    how: 'By road: from Delhi/Faridabad. By rail: nearest Faridabad. By air: Delhi IGI. (Schedules: Pending Verification)',
    culture: 'Crafts and cultural fair heritage.',
    food: 'Food stalls during Mela; local fare.',
    tips: 'Visit during Mela for crafts; carry cash; expect crowds.',
    attractions: ['Surajkund Reservoir','Crafts Mela','Anangpur Dam (nearby)'],
    source: 'https://haryanatourism.gov.in/'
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
      ['destination', destId, 'Haryana Tourism (official)', v.source, 'core_fields', today, 'Batch 12 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
