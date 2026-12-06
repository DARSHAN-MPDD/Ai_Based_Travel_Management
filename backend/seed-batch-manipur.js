const { pool } = require('./config/database');

const data = {
  'imphal': {
    short: 'Capital of Manipur with Kangla Fort and markets.',
    detail: 'Imphal is the capital of Manipur, known for Kangla Fort, Ima Keithel (women\'s market), war cemeteries and as a gateway to Loktak Lake.',
    best: 'October to March',
    how: 'By air: Imphal Airport (IMF). By rail: nearest Dimapur (Nagaland). By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Meitei culture; traditional markets.',
    food: 'Manipuri cuisine, eromba, singju.',
    tips: 'Respect local customs; carry cash; check security advisories.',
    attractions: ['Kangla Fort','Ima Keithel','War Cemeteries'],
    source: 'https://tourism.manipur.gov.in/'
  },
  'kangla-fort': {
    short: 'Historic fort and sacred site in Imphal.',
    detail: 'Kangla Fort is a historic and sacred site in Imphal, former seat of Manipuri kings, with temples, coronation hall and archaeological remains.',
    best: 'October to March',
    how: 'By road: central Imphal. By air: Imphal Airport. By rail: nearest Dimapur. (Schedules: Pending Verification)',
    culture: 'Meitei royal heritage.',
    food: 'Local Manipuri meals.',
    tips: 'Follow dress code; photography restrictions; hire guide.',
    attractions: ['Coronation Hall','Temples','Archaeological Remains'],
    source: 'https://tourism.manipur.gov.in/'
  },
  'keibul-lamjao': {
    short: 'Only floating national park in the world.',
    detail: 'Keibul Lamjao National Park is the only floating national park in the world, home to the endangered Sangai (brow-antlered deer) on Loktak Lake.',
    best: 'November to March',
    how: 'By road: from Imphal (approx. 50 km) to Loktak. By air: Imphal Airport. By rail: nearest Dimapur. (Schedules: Pending Verification)',
    culture: 'Wetland conservation and tribal fishing.',
    food: 'Local fare; carry snacks.',
    tips: 'Visit early; carry binoculars; check boat availability.',
    attractions: ['Sangai Deer','Floating Phumdis','Birdwatching'],
    source: 'https://tourism.manipur.gov.in/'
  },
  'loktak-lake': {
    short: 'Largest freshwater lake in Northeast with phumdis.',
    detail: 'Loktak Lake is the largest freshwater lake in Northeast India, famous for floating phumdis (vegetation masses) and Sendra Island. It supports fishing communities.',
    best: 'October to March',
    how: 'By road: from Imphal (approx. 48 km). By air: Imphal Airport. By rail: nearest Dimapur. (Schedules: Pending Verification)',
    culture: 'Fishing communities; phumdi lifestyle.',
    food: 'Fish dishes, Manipuri cuisine.',
    tips: 'Boat rides available; carry water; check weather.',
    attractions: ['Phumdis','Sendra Island','Loktak Viewpoint'],
    source: 'https://tourism.manipur.gov.in/'
  },
  'ukhrul': {
    short: 'Hill town known for Shirui lily and Tangkhul culture.',
    detail: 'Ukhrul is a hill town in Manipur, known for the Shirui (Siroy) lily, Tangkhul Naga culture and scenic hills.',
    best: 'April to June (Shirui lily season)',
    how: 'By road: from Imphal (approx. 85 km). By air: Imphal Airport. By rail: nearest Dimapur. (Schedules: Pending Verification)',
    culture: 'Tangkhul Naga traditions.',
    food: 'Naga cuisine; local dishes.',
    tips: 'Carry warm clothing; check road conditions; respect tribal customs.',
    attractions: ['Shirui Hills','Tangkhul Villages','Khayang Peak'],
    source: 'https://tourism.manipur.gov.in/'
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
      ['destination', destId, 'Manipur Tourism (official)', v.source, 'core_fields', today, 'Batch 21 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
