const { pool } = require('./config/database');

const data = {
  'bhubaneswar': {
    short: 'Temple city and capital of Odisha.',
    detail: 'Bhubaneswar is the capital of Odisha, known as the Temple City, with Lingaraj Temple, Udayagiri/Khandagiri caves and modern planned sectors.',
    best: 'October to March',
    how: 'By air: Biju Patnaik International Airport (BBI). By rail: Bhubaneswar station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Temple architecture and Odia culture.',
    food: 'Odia thali, dalma, sweets (rasgulla).',
    tips: 'Visit temples early; dress modestly; carry water.',
    attractions: ['Lingaraj Temple','Udayagiri Caves','Khandagiri Caves'],
    source: 'https://odishatourism.gov.in/'
  },
  'chilika-lake': {
    short: 'Largest coastal lagoon in India with dolphins.',
    detail: 'Chilika Lake is Asia\'s largest coastal lagoon, known for Irrawaddy dolphins, migratory birds and fishing communities. Boat rides from Satapada/Puri.',
    best: 'November to February (migratory birds)',
    how: 'By road: from Puri/Bhubaneswar to Satapada. By rail: nearest Puri/Khurda. By air: Bhubaneswar. (Schedules: Pending Verification)',
    culture: 'Fishing communities; birdwatching.',
    food: 'Seafood; carry snacks.',
    tips: 'Book boat in advance; carry binoculars; avoid monsoon.',
    attractions: ['Dolphin Watching','Bird Sanctuary','Nalabana Island'],
    source: 'https://odishatourism.gov.in/'
  },
  'cuttack': {
    short: 'Silver city with Barabati Fort and filigree work.',
    detail: 'Cuttack is known as the Silver City for its filigree work, Barabati Fort, and Durga Puja celebrations. It is an old trading centre.',
    best: 'October to March',
    how: 'By road: from Bhubaneswar (approx. 30 km). By rail: Cuttack Junction. By air: Bhubaneswar. (Schedules: Pending Verification)',
    culture: 'Filigree craft and festival culture.',
    food: 'Dahibara aloodum, chaat, sweets.',
    tips: 'Visit during Durga Puja; carry cash; check traffic.',
    attractions: ['Barabati Fort','Silver Filigree','Durga Puja'],
    source: 'https://odishatourism.gov.in/'
  },
  'konark': {
    short: 'UNESCO World Heritage Sun Temple.',
    detail: 'Konark Sun Temple is a UNESCO World Heritage Site, a 13th-century temple shaped like a chariot with intricate stone carvings. It is near Chandrabhaga Beach.',
    best: 'October to March',
    how: 'By road: from Puri (approx. 35 km). By rail: nearest Puri. By air: Bhubaneswar. (Schedules: Pending Verification)',
    culture: 'Temple architecture and Odissi dance festival.',
    food: 'Local Odia meals; carry water.',
    tips: 'Hire guide; visit early; carry water; check festival dates.',
    attractions: ['Sun Temple','Chandrabhaga Beach','Konark Dance Festival'],
    source: 'https://odishatourism.gov.in/'
  },
  'puri': {
    short: 'Pilgrimage city with Jagannath Temple and beach.',
    detail: 'Puri is a major pilgrimage city, home to the Jagannath Temple and the Rath Yatra. It also has a popular beach and is part of the Char Dham.',
    best: 'October to March; Rath Yatra (June/July)',
    how: 'By rail: Puri station. By road: from Bhubaneswar (approx. 60 km). By air: Bhubaneswar. (Schedules: Pending Verification)',
    culture: 'Jagannath culture; Rath Yatra traditions.',
    food: 'Mahaprasad, Odia cuisine.',
    tips: 'Dress modestly for temple; book in advance during Rath Yatra; beware sea currents.',
    attractions: ['Jagannath Temple','Puri Beach','Rath Yatra'],
    source: 'https://odishatourism.gov.in/'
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
      ['destination', destId, 'Odisha Tourism (official)', v.source, 'core_fields', today, 'Batch 25 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
