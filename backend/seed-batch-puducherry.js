const { pool } = require('./config/database');

const data = {
  'arikamedu': {
    short: 'Ancient Roman trade port archaeological site.',
    detail: 'Arikamedu is an archaeological site near Puducherry, evidence of ancient Roman trade links with India. Ruins of a Roman trading settlement have been excavated.',
    best: 'October to March',
    how: 'By road: from Puducherry (approx. 7 km). By rail: Puducherry station. By air: Chennai/Puducherry. (Schedules: Pending Verification)',
    culture: 'Ancient Indo-Roman trade heritage.',
    food: 'Carry snacks; limited facilities.',
    tips: 'Hire guide; carry water; limited shade.',
    attractions: ['Archaeological Ruins','Museum (nearby)','River View'],
    source: 'https://tourism.puducherry.gov.in/'
  },
  'auroville': {
    short: 'International township with Matrimandir.',
    detail: 'Auroville is an international township near Puducherry, known for the Matrimandir (golden sphere), sustainable living and community experiments.',
    best: 'October to March',
    how: 'By road: from Puducherry (approx. 10 km). By rail: Puducherry station. By air: Chennai/Puducherry. (Schedules: Pending Verification)',
    culture: 'Spiritual and sustainable community.',
    food: 'Cafes and community kitchens.',
    tips: 'Book Matrimandir viewing; rent bicycle; carry water.',
    attractions: ['Matrimandir','Visitor Centre','Botanical Gardens'],
    source: 'https://tourism.puducherry.gov.in/'
  },
  'ousteri-lake': {
    short: 'Bird sanctuary lake near Puducherry.',
    detail: 'Ousteri Lake is a bird sanctuary and wetland near Puducherry, popular for birdwatching and boating.',
    best: 'November to February (migratory birds)',
    how: 'By road: from Puducherry (approx. 10 km). By rail: Puducherry station. By air: Chennai/Puducherry. (Schedules: Pending Verification)',
    culture: 'Wetland conservation.',
    food: 'Carry snacks.',
    tips: 'Carry binoculars; visit early; check boat availability.',
    attractions: ['Birdwatching','Boating','Wetland Views'],
    source: 'https://tourism.puducherry.gov.in/'
  },
  'paradise-beach': {
    short: 'Secluded beach accessible by boat.',
    detail: 'Paradise Beach (Chunnambar) is a secluded beach accessible by boat from Chunnambar backwaters, known for clean sand and calm waters.',
    best: 'October to March',
    how: 'By boat: from Chunnambar boat house. By road: to Chunnambar from Puducherry. (Schedules: Pending Verification)',
    culture: 'Beach leisure.',
    food: 'Beach shacks; carry water.',
    tips: 'Check boat timings; carry sunscreen; avoid swimming in rough seas.',
    attractions: ['Beach','Boat Ride','Water Sports'],
    source: 'https://tourism.puducherry.gov.in/'
  },
  'puducherry': {
    short: 'Former French colony with promenade and Aurobindo Ashram.',
    detail: 'Puducherry (Pondicherry) is a Union Territory known for French colonial architecture, Promenade Beach, Sri Aurobindo Ashram and Auroville nearby.',
    best: 'October to March',
    how: 'By air: Puducherry Airport (PNY) or Chennai. By rail: Puducherry station. By road: from Chennai (approx. 150 km). (Schedules: Pending Verification)',
    culture: 'French-Indian fusion; ashram culture.',
    food: 'French and Tamil cuisine; cafes.',
    tips: 'Walk the promenade; rent bicycle; carry sunscreen.',
    attractions: ['Promenade Beach','Sri Aurobindo Ashram','French Quarter'],
    source: 'https://tourism.puducherry.gov.in/'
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
      ['destination', destId, 'Puducherry Tourism (official)', v.source, 'core_fields', today, 'Batch 26 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
