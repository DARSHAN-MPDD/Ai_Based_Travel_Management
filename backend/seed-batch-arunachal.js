const { pool } = require('./config/database');

const data = {
  'bomdila': {
    short: 'Hill town in West Kameng with monasteries and Himalayan views.',
    detail: 'Bomdila is a hill town in West Kameng district, known for its Buddhist monasteries, apple orchards and panoramic views of the Himalayas. It serves as a base for trips to Tawang.',
    best: 'April to October',
    how: 'By road: approx. 180 km from Tezpur/Itanagar region via NH13. By air: nearest airport Tezpur (Assam) or Guwahati. By rail: nearest major railhead Rangapara North (Assam). (Schedules: Pending Verification)',
    culture: 'Monpa tribal culture with Tibetan Buddhist influence; monasteries and festivals.',
    food: 'Thukpa, momos, local Monpa cuisine; limited restaurants.',
    tips: 'Carry warm clothing; permits (ILP) required for Arunachal; check road conditions in monsoon.',
    attractions: ['Bomdila Monastery','Craft Centre','View Point'],
    source: 'https://arunachaltourism.com/'
  },
  'itanagar': {
    short: 'Capital of Arunachal Pradesh with Ita Fort and Gompa.',
    detail: 'Itanagar is the capital of Arunachal Pradesh, featuring the 14th-15th century Ita Fort (brick fort), Ganga Lake (Gyakar Sinyi) and the Buddhist Gompa. It is the administrative and cultural centre of the state.',
    best: 'October to April',
    how: 'By air: nearest airport Hollongi (Itanagar) or Lilabari (Assam). By rail: nearest railhead Harmuti/Naharlagun. By road: connected via NH415. (Schedules: Pending Verification)',
    culture: 'Nyishi and other tribal communities; mix of traditional and modern.',
    food: 'Rice, meat, bamboo shoot dishes; local tribal cuisine.',
    tips: 'ILP required; carry cash; limited night transport.',
    attractions: ['Ita Fort','Ganga Lake','Buddhist Gompa'],
    source: 'https://arunachaltourism.com/'
  },
  'namdapha-national-park': {
    short: 'Biodiversity hotspot in eastern Arunachal with rare wildlife.',
    detail: 'Namdapha National Park in Changlang district is one of India\'s largest protected areas and a biodiversity hotspot, home to tigers, clouded leopards, red pandas and hornbills. It spans tropical to alpine zones.',
    best: 'November to March',
    how: 'By road: from Miao (approx. 25 km) accessible from Tinsukia (Assam). By air: nearest airport Dibrugarh. By rail: nearest railhead Tinsukia. (Schedules: Pending Verification)',
    culture: 'Lisu, Chakma and other tribal communities in buffer zones.',
    food: 'Basic local fare; carry provisions for treks.',
    tips: 'Permits required; hire local guides; limited facilities—plan ahead; leeches in monsoon.',
    attractions: ['Trekking Trails','Wildlife Spotting','Deban Camp'],
    source: 'https://arunachaltourism.com/'
  },
  'tawang': {
    short: 'High-altitude town with Tawang Monastery and Sela Pass.',
    detail: 'Tawang is a high-altitude town famous for the Tawang Monastery (largest in India), Sela Pass, and war memorials. It offers stunning Himalayan landscapes and Tibetan Buddhist heritage.',
    best: 'March to October (avoid heavy winter snow)',
    how: 'By road: from Bomdila via Sela Pass (approx. 180 km, high-altitude). By air: nearest airport Tezpur/Guwahati. By rail: nearest Rangapara North. (Schedules: Pending Verification)',
    culture: 'Monpa Buddhist culture; festivals like Losar.',
    food: 'Thukpa, momos, butter tea; limited options.',
    tips: 'Acclimatise for altitude; ILP required; carry warm clothing; check road conditions.',
    attractions: ['Tawang Monastery','Sela Pass','Tawang War Memorial'],
    source: 'https://arunachaltourism.com/'
  },
  'ziro-valley': {
    short: 'UNESCO tentative site known for Apatani tribe and rice-fish farming.',
    detail: 'Ziro Valley in Lower Subansiri district is known for the Apatani tribe, their unique rice-fish farming and the Ziro Music Festival. It is a UNESCO World Heritage tentative site with pine hills.',
    best: 'March to October (festival in September)',
    how: 'By road: from Itanagar (approx. 115 km) via NH13. By air: nearest airport Lilabari/Itanagar. By rail: nearest Naharlagun/Harmuti. (Schedules: Pending Verification)',
    culture: 'Apatani tribe with distinctive facial tattoos and nose plugs (older generation); sustainable farming.',
    food: 'Rice, pork, bamboo shoot; local Apatani dishes.',
    tips: 'ILP required; respect tribal customs; book accommodation early during festival.',
    attractions: ['Apatani Villages','Talley Valley Wildlife Sanctuary','Ziro Music Festival'],
    source: 'https://arunachaltourism.com/'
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
      ['destination', destId, 'Arunachal Tourism (official)', v.source, 'core_fields', today, 'Batch 3 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
