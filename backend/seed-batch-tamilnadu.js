const { pool } = require('./config/database');

const data = {
  'chennai': {
    short: 'Capital of Tamil Nadu with Marina Beach and temples.',
    detail: 'Chennai is the capital of Tamil Nadu, known for Marina Beach, Kapaleeshwarar Temple, Fort St. George and classical arts.',
    best: 'November to February',
    how: 'By air: Chennai International Airport (MAA). By rail: Chennai Central/Egmore. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Tamil culture; classical music and dance.',
    food: 'Idli, dosa, filter coffee, Chettinad cuisine.',
    tips: 'Avoid summer heat; use metro; carry water.',
    attractions: ['Marina Beach','Kapaleeshwarar Temple','Fort St. George'],
    source: 'https://www.tamilnadutourism.tn.gov.in/'
  },
  'kodaikanal': {
    short: 'Hill station with lake and pine forests.',
    detail: 'Kodaikanal is a hill station in the Palani Hills, known for Kodai Lake, Coaker\'s Walk, Pillar Rocks and pine forests.',
    best: 'April to June; September to October',
    how: 'By road: from Madurai (approx. 120 km) or Coimbatore. By rail: nearest Kodai Road. By air: nearest Madurai. (Schedules: Pending Verification)',
    culture: 'Hill station leisure.',
    food: 'Homemade chocolates, local cuisine.',
    tips: 'Carry warm clothing; book in advance; check road conditions.',
    attractions: ['Kodai Lake','Coaker\'s Walk','Pillar Rocks'],
    source: 'https://www.tamilnadutourism.tn.gov.in/'
  },
  'madurai': {
    short: 'Temple city with Meenakshi Amman Temple.',
    detail: 'Madurai is one of the oldest cities, known for the Meenakshi Amman Temple, Thirumalai Nayakkar Mahal and jasmine (malligai).',
    best: 'October to March',
    how: 'By air: Madurai Airport (IXM). By rail: Madurai Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Tamil temple culture; festivals.',
    food: 'Jigarthanda, idli, dosa, Chettinad.',
    tips: 'Visit temple early; dress modestly; carry water.',
    attractions: ['Meenakshi Amman Temple','Thirumalai Nayakkar Mahal','Gandhi Museum'],
    source: 'https://www.tamilnadutourism.tn.gov.in/'
  },
  'mahabalipuram': {
    short: 'UNESCO World Heritage shore temples.',
    detail: 'Mahabalipuram (Mamallapuram) is a UNESCO World Heritage Site known for Shore Temple, Pancha Rathas and rock-cut caves.',
    best: 'October to March',
    how: 'By road: from Chennai (approx. 55 km) via ECR. By rail: nearest Chengalpattu. By air: Chennai. (Schedules: Pending Verification)',
    culture: 'Pallava architecture heritage.',
    food: 'Seafood, South Indian meals.',
    tips: 'Visit early; carry water; avoid midday heat.',
    attractions: ['Shore Temple','Pancha Rathas','Arjuna\'s Penance'],
    source: 'https://www.tamilnadutourism.tn.gov.in/'
  },
  'ooty': {
    short: 'Queen of Hill Stations with tea gardens.',
    detail: 'Ooty (Udhagamandalam) is a hill station in the Nilgiris, known for Ooty Lake, Botanical Gardens, tea plantations and the Nilgiri Mountain Railway.',
    best: 'March to June; September to November',
    how: 'By road: from Coimbatore (approx. 90 km). By rail: Nilgiri Mountain Railway from Mettupalayam. By air: nearest Coimbatore. (Schedules: Pending Verification)',
    culture: 'Colonial hill station; tea culture.',
    food: 'Homemade chocolates, tea, South Indian.',
    tips: 'Book toy train in advance; carry warm clothing; check road conditions.',
    attractions: ['Ooty Lake','Botanical Gardens','Nilgiri Mountain Railway'],
    source: 'https://www.tamilnadutourism.tn.gov.in/'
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
      ['destination', destId, 'Tamil Nadu Tourism (official)', v.source, 'core_fields', today, 'Batch 30 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
