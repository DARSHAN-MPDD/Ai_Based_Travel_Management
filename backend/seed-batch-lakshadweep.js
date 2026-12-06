const { pool } = require('./config/database');

const data = {
  'agatti': {
    short: 'Island with airstrip and coral lagoons.',
    detail: 'Agatti is one of the inhabited islands of Lakshadweep, known for its airstrip, coral lagoons and water sports. It serves as a gateway to other islands.',
    best: 'October to May',
    how: 'By air: Agatti Airport (AGX) with flights from Kochi. By sea: passenger ships from Kochi. (Schedules: Pending Verification)',
    culture: 'Island fishing communities; Islamic traditions.',
    food: 'Seafood, coconut-based dishes, tuna.',
    tips: 'Permits required; book flights in advance; carry cash; limited ATMs.',
    attractions: ['Lagoon Views','Water Sports','Coral Reefs'],
    source: 'https://lakshadweeptourism.com/'
  },
  'bangaram': {
    short: 'Uninhabited island resort with beaches and diving.',
    detail: 'Bangaram is an uninhabited island resort in Lakshadweep, known for pristine beaches, diving and snorkelling. It is accessible by boat from Agatti.',
    best: 'October to May',
    how: 'By boat: from Agatti. By air: nearest Agatti Airport. (Schedules: Pending Verification)',
    culture: 'Resort island; conservation-focused.',
    food: 'Resort dining; seafood.',
    tips: 'Book resort in advance; carry essentials; limited medical facilities.',
    attractions: ['Beaches','Scuba Diving','Snorkelling'],
    source: 'https://lakshadweeptourism.com/'
  },
  'kadmat': {
    short: 'Island known for coral reefs and water sports.',
    detail: 'Kadmat (Cardamom Island) is known for its coral reefs, water sports and marine life. It has tourist huts and diving facilities.',
    best: 'October to May',
    how: 'By boat: from Agatti/Kavaratti. By air: nearest Agatti. (Schedules: Pending Verification)',
    culture: 'Island communities; fishing.',
    food: 'Seafood, local dishes.',
    tips: 'Permits required; book in advance; carry cash.',
    attractions: ['Coral Reefs','Water Sports','Marine Life'],
    source: 'https://lakshadweeptourism.com/'
  },
  'kavaratti': {
    short: 'Capital of Lakshadweep with lagoons and mosques.',
    detail: 'Kavaratti is the capital of Lakshadweep, known for its lagoon, Ujra Mosque, marine aquarium and water sports. It is the administrative centre.',
    best: 'October to May',
    how: 'By sea: from Kochi. By air: nearest Agatti. (Schedules: Pending Verification)',
    culture: 'Islamic traditions; island life.',
    food: 'Seafood, coconut dishes.',
    tips: 'Permits required; book in advance; carry cash.',
    attractions: ['Ujra Mosque','Marine Aquarium','Lagoon'],
    source: 'https://lakshadweeptourism.com/'
  },
  'minicoy': {
    short: 'Southernmost island with lighthouse and Maldivian influence.',
    detail: 'Minicoy is the southernmost island of Lakshadweep, known for its lighthouse, tuna fishing and Maldivian cultural influence (Dhivehi language).',
    best: 'October to May',
    how: 'By sea: from Kochi. By air: nearest Agatti. (Schedules: Pending Verification)',
    culture: 'Maldivian-influenced; tuna fishing heritage.',
    food: 'Tuna dishes, coconut-based cuisine.',
    tips: 'Permits required; remote—plan ahead; carry essentials.',
    attractions: ['Lighthouse','Tuna Fishing','Village Tour'],
    source: 'https://lakshadweeptourism.com/'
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
      ['destination', destId, 'Lakshadweep Tourism (official)', v.source, 'core_fields', today, 'Batch 18 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
