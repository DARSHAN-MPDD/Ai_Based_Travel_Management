const { pool } = require('./config/database');

const data = {
  'jaipur': {
    short: 'Pink City with forts and palaces.',
    detail: 'Jaipur, the Pink City, is known for Amber Fort, City Palace, Hawa Mahal and Jantar Mantar. It is part of the Golden Triangle.',
    best: 'October to March',
    how: 'By air: Jaipur International Airport (JAI). By rail: Jaipur Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Rajput heritage; festivals.',
    food: 'Dal baati churma, ghewar, Rajasthani thali.',
    tips: 'Visit forts early; carry water; dress modestly in temples.',
    attractions: ['Amber Fort','Hawa Mahal','Jantar Mantar'],
    source: 'https://tourism.rajasthan.gov.in/'
  },
  'jaisalmer': {
    short: 'Golden City with fort and desert.',
    detail: 'Jaisalmer is known for its golden sandstone fort (living fort), havelis and Sam Sand Dunes desert safaris.',
    best: 'October to March',
    how: 'By air: nearest Jodhpur. By rail: Jaisalmer station. By road: from Jodhpur. (Schedules: Pending Verification)',
    culture: 'Desert culture; folk music.',
    food: 'Ker sangri, dal baati, desert cuisine.',
    tips: 'Book desert camp in advance; carry warm clothing at night; avoid summer.',
    attractions: ['Jaisalmer Fort','Patwon Ki Haveli','Sam Sand Dunes'],
    source: 'https://tourism.rajasthan.gov.in/'
  },
  'jodhpur': {
    short: 'Blue City with Mehrangarh Fort.',
    detail: 'Jodhpur, the Blue City, is known for Mehrangarh Fort, Umaid Bhawan Palace, Jaswant Thada and blue-painted old city.',
    best: 'October to March',
    how: 'By air: Jodhpur Airport (JDH). By rail: Jodhpur Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Rajput and Marwari culture.',
    food: 'Mirchi bada, mawa kachori, Rajasthani thali.',
    tips: 'Visit fort early; carry water; wear comfortable shoes.',
    attractions: ['Mehrangarh Fort','Umaid Bhawan Palace','Jaswant Thada'],
    source: 'https://tourism.rajasthan.gov.in/'
  },
  'pushkar': {
    short: 'Holy town with lake and camel fair.',
    detail: 'Pushkar is a holy town known for Pushkar Lake, Brahma Temple and the annual Pushkar Camel Fair.',
    best: 'October to March (Camel Fair in Nov)',
    how: 'By road: from Ajmer (approx. 15 km). By rail: nearest Ajmer. By air: nearest Jaipur. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage; camel fair.',
    food: 'Vegetarian meals; malpua.',
    tips: 'Dress modestly; no alcohol/meat in town; book during fair.',
    attractions: ['Pushkar Lake','Brahma Temple','Camel Fair'],
    source: 'https://tourism.rajasthan.gov.in/'
  },
  'udaipur': {
    short: 'City of Lakes with palaces and boat rides.',
    detail: 'Udaipur, the City of Lakes, is known for Lake Pichola, City Palace, Jag Mandir and romantic boat rides.',
    best: 'October to March',
    how: 'By air: Maharana Pratap Airport (UDR). By rail: Udaipur City station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Mewar Rajput heritage.',
    food: 'Dal baati, gatte ki sabzi, sweets.',
    tips: 'Book boat rides; carry water; visit early.',
    attractions: ['City Palace','Lake Pichola','Jag Mandir'],
    source: 'https://tourism.rajasthan.gov.in/'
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
      ['destination', destId, 'Rajasthan Tourism (official)', v.source, 'core_fields', today, 'Batch 28 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
