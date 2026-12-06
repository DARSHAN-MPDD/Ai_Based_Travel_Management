const { pool } = require('./config/database');

const data = {
  'cherrapunji': {
    short: 'Wettest place on Earth with waterfalls and caves.',
    detail: 'Cherrapunji (Sohra) is known for heavy rainfall, Nohkalikai Falls, Mawsmai Caves and living root bridges. It is a scenic hill area.',
    best: 'October to May',
    how: 'By road: from Shillong (approx. 55 km). By air: nearest Shillong/Guwahati. By rail: nearest Guwahati. (Schedules: Pending Verification)',
    culture: 'Khasi culture; eco-tourism.',
    food: 'Khasi cuisine; jadoh (rice and meat).',
    tips: 'Carry rain gear; check road conditions; visit waterfalls post-monsoon.',
    attractions: ['Nohkalikai Falls','Mawsmai Caves','Living Root Bridges (nearby)'],
    source: 'https://meghalayatourism.in/'
  },
  'dawki': {
    short: 'Border town with crystal-clear Umngot River.',
    detail: 'Dawki is a border town with Bangladesh, famous for the crystal-clear Umngot River and boat rides. It is a scenic and popular spot.',
    best: 'October to April',
    how: 'By road: from Shillong (approx. 80 km). By air: nearest Shillong/Guwahati. By rail: nearest Guwahati. (Schedules: Pending Verification)',
    culture: 'Border trade and Khasi culture.',
    food: 'Local Khasi fare; carry snacks.',
    tips: 'Visit in winter for clear water; carry ID for border area; check boat availability.',
    attractions: ['Umngot River','Boating','Dawki Bridge'],
    source: 'https://meghalayatourism.in/'
  },
  'mawlynnong': {
    short: 'Asia\'s cleanest village with living root bridge.',
    detail: 'Mawlynnong is known as Asia\'s cleanest village, with living root bridges, sky view platforms and eco-tourism.',
    best: 'October to May',
    how: 'By road: from Shillong (approx. 80 km). By air: nearest Shillong/Guwahati. By rail: nearest Guwahati. (Schedules: Pending Verification)',
    culture: 'Khasi village life; eco-tourism.',
    food: 'Local Khasi cuisine.',
    tips: 'Respect village rules; carry cash; limited facilities.',
    attractions: ['Living Root Bridge','Sky View Platform','Village Walk'],
    source: 'https://meghalayatourism.in/'
  },
  'nongriat': {
    short: 'Village with double-decker living root bridge.',
    detail: 'Nongriat is a village accessible by a steep trek, famous for the double-decker living root bridge and rainbow falls. It is a popular trekking destination.',
    best: 'October to May',
    how: 'By trek: from Tyrna village (approx. 3000 steps). By road: to Tyrna from Cherrapunji. (Schedules: Pending Verification)',
    culture: 'Khasi tribal culture.',
    food: 'Basic local fare; carry snacks.',
    tips: 'Strenuous trek; carry water; hire guide; start early.',
    attractions: ['Double-Decker Root Bridge','Rainbow Falls','Trekking'],
    source: 'https://meghalayatourism.in/'
  },
  'shillong': {
    short: 'Capital of Meghalaya with lakes and waterfalls.',
    detail: 'Shillong is the capital of Meghalaya, known as the Scotland of the East, with Umiam Lake, Shillong Peak, Elephant Falls and a vibrant music scene.',
    best: 'September to May',
    how: 'By air: Shillong Airport (SHL) or Guwahati. By road: from Guwahati (approx. 100 km). By rail: nearest Guwahati. (Schedules: Pending Verification)',
    culture: 'Khasi culture; music and education hub.',
    food: 'Khasi cuisine, momos, street food.',
    tips: 'Carry warm clothing; check traffic; book accommodation in peak season.',
    attractions: ['Umiam Lake','Elephant Falls','Shillong Peak'],
    source: 'https://meghalayatourism.in/'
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
      ['destination', destId, 'Meghalaya Tourism (official)', v.source, 'core_fields', today, 'Batch 22 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
