const { pool } = require('./config/database');

const data = {
  'gulmarg': {
    short: 'Ski resort and meadow in the Pir Panjal range.',
    detail: 'Gulmarg is a meadow and ski resort in the Pir Panjal range, known for the Gulmarg Gondola (one of the highest cable cars), skiing and golf course. It offers alpine scenery.',
    best: 'December to March (snow); April to June (meadows)',
    how: 'By road: from Srinagar (approx. 50 km). By air: Srinagar Airport (SXR). By rail: nearest Jammu/Udhampur. (Schedules: Pending Verification)',
    culture: 'Kashmiri culture; winter sports.',
    food: 'Kashmiri wazwan, kahwa.',
    tips: 'Book gondola in advance; carry warm clothing; check avalanche advisories.',
    attractions: ['Gulmarg Gondola','Skiing Slopes','Golf Course'],
    source: 'https://www.jktourism.org/'
  },
  'jammu': {
    short: 'City of temples and gateway to Vaishno Devi.',
    detail: 'Jammu is known as the City of Temples, with Raghunath Temple, and is the gateway to Vaishno Devi shrine in Katra. It has Dogra heritage and forts.',
    best: 'October to March',
    how: 'By air: Jammu Airport (IXJ). By rail: Jammu Tawi station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Dogra culture; Hindu pilgrimage traditions.',
    food: 'Rajma chawal, kaladi, Dogra cuisine.',
    tips: 'Book Vaishno Devi yatra; carry ID; avoid peak summer.',
    attractions: ['Raghunath Temple','Bahu Fort','Vaishno Devi (nearby)'],
    source: 'https://www.jktourism.org/'
  },
  'pahalgam': {
    short: 'Valley town and base for Amarnath Yatra.',
    detail: 'Pahalgam is a valley town on the Lidder River, known for Betaab Valley, Aru Valley and as a base for the Amarnath Yatra. It offers trekking and river rafting.',
    best: 'April to November',
    how: 'By road: from Srinagar (approx. 95 km). By air: Srinagar Airport. By rail: nearest Jammu/Udhampur. (Schedules: Pending Verification)',
    culture: 'Kashmiri pastoral and pilgrimage culture.',
    food: 'Kashmiri cuisine; trout.',
    tips: 'Book in advance during Yatra; carry warm clothing; check weather.',
    attractions: ['Betaab Valley','Aru Valley','Lidder River Rafting'],
    source: 'https://www.jktourism.org/'
  },
  'patnitop': {
    short: 'Hill resort with meadows and paragliding.',
    detail: 'Patnitop is a hill resort in Udhampur district known for meadows, paragliding and snow in winter. It is a popular weekend getaway.',
    best: 'April to June; December to February (snow)',
    how: 'By road: from Jammu (approx. 110 km) via NH. By rail: nearest Udhampur. By air: Jammu Airport. (Schedules: Pending Verification)',
    culture: 'Hill station leisure.',
    food: 'Local cuisine; dhabas.',
    tips: 'Carry warm clothing; check road conditions in winter.',
    attractions: ['Meadows','Paragliding','Nathatop (nearby)'],
    source: 'https://www.jktourism.org/'
  },
  'srinagar': {
    short: 'Summer capital with Dal Lake and houseboats.',
    detail: 'Srinagar is the summer capital of Jammu and Kashmir, famous for Dal Lake, houseboats, Mughal gardens (Shalimar, Nishat) and shikara rides.',
    best: 'April to October',
    how: 'By air: Srinagar Airport (SXR). By road: from Jammu (approx. 260 km) via NH44. By rail: nearest Jammu/Udhampur. (Schedules: Pending Verification)',
    culture: 'Kashmiri culture; handicrafts and houseboats.',
    food: 'Wazwan, kahwa, street food.',
    tips: 'Book houseboat in advance; carry warm clothing; check security advisories.',
    attractions: ['Dal Lake','Shalimar Bagh','Shankaracharya Temple'],
    source: 'https://www.jktourism.org/'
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
      ['destination', destId, 'J&K Tourism (official)', v.source, 'core_fields', today, 'Batch 14 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
