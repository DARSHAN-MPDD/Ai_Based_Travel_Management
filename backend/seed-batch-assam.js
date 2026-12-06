const { pool } = require('./config/database');

const data = {
  'guwahati': {
    short: 'Gateway to Northeast India with Kamakhya Temple and Brahmaputra riverfront.',
    detail: 'Guwahati is the largest city in Assam and gateway to Northeast India, known for the Kamakhya Temple, Umananda Island, Brahmaputra river cruises and Pobitora Wildlife Sanctuary nearby.',
    best: 'October to April',
    how: 'By air: Lokpriya Gopinath Bordoloi International Airport (GAU). By rail: Guwahati railway station (major junction). By road: NH27/NH17 connectivity. (Schedules: Pending Verification)',
    culture: 'Assamese culture with Bihu festivals; mix of tribal and mainstream traditions.',
    food: 'Assamese thali, fish tenga, pitha, tea.',
    tips: 'Book Kamakhya darshan; avoid monsoon flooding; carry mosquito repellent.',
    attractions: ['Kamakhya Temple','Umananda Island','Brahmaputra River Cruise'],
    source: 'https://tourism.assam.gov.in/'
  },
  'haflong': {
    short: 'Only hill station of Assam with scenic valleys and lakes.',
    detail: 'Haflong is the only hill station in Assam, located in Dima Hasao district, known for Haflong Lake, Jatinga bird phenomenon and scenic hill landscapes.',
    best: 'October to April',
    how: 'By rail: Haflong Hill railway station (meter gauge, limited services). By road: from Silchar/Guwahati via NH. By air: nearest airport Silchar. (Schedules: Pending Verification)',
    culture: 'Dimasa and other tribal communities; distinct hill culture.',
    food: 'Local tribal cuisine, rice, meat dishes.',
    tips: 'Check road/rail status (landslides in monsoon); limited accommodation; carry cash.',
    attractions: ['Haflong Lake','Jatinga','Maibong (nearby)'],
    source: 'https://tourism.assam.gov.in/'
  },
  'kaziranga-national-park': {
    short: 'UNESCO World Heritage Site famous for one-horned rhinoceros.',
    detail: 'Kaziranga National Park in Assam is a UNESCO World Heritage Site renowned for the Indian one-horned rhinoceros, tigers, elephants and wild buffalo. Jeep and elephant safaris are popular.',
    best: 'November to April (park closed during monsoon)',
    how: 'By road: from Guwahati (approx. 200 km) via NH37. By air: nearest airport Jorhat/Tezpur/Guwahati. By rail: nearest Furkating. (Schedules: Pending Verification)',
    culture: 'Surrounding Assamese villages; conservation-focused tourism.',
    food: 'Assamese meals; limited options inside park; carry snacks.',
    tips: 'Book safaris in advance; follow park rules; avoid flash photography; carry binoculars.',
    attractions: ['Jeep Safari','Elephant Safari','One-horned Rhinoceros'],
    source: 'https://tourism.assam.gov.in/'
  },
  'majuli': {
    short: 'World\'s largest river island on the Brahmaputra.',
    detail: 'Majuli is a river island in the Brahmaputra and a centre of Vaishnavite culture with satras (monasteries). It is known for mask-making, pottery and Mishing tribal villages.',
    best: 'October to March',
    how: 'By ferry: from Nimati Ghat (Jorhat) to Majuli. By air: nearest airport Jorhat. By road: to Nimati Ghat from Jorhat/Guwahati. (Schedules: Pending Verification)',
    culture: 'Vaishnavite satra culture; Mishing tribal traditions.',
    food: 'Rice, fish, pitha, local Mishing dishes.',
    tips: 'Ferry timings depend on water level; book accommodation in advance; respect satra customs.',
    attractions: ['Satras (Monasteries)','Mask Making','Mishing Villages'],
    source: 'https://tourism.assam.gov.in/'
  },
  'sivasagar': {
    short: 'Historic Ahom kingdom capital with temples and tanks.',
    detail: 'Sivasagar was the capital of the Ahom kingdom, known for Sivadol (one of tallest Shiva temples), Rang Ghar (amphitheatre) and Talatal Ghar. It reflects Ahom architecture and history.',
    best: 'October to March',
    how: 'By air: nearest airport Jorhat/Dibrugarh. By rail: Sivasagar Town station. By road: connected via NH. (Schedules: Pending Verification)',
    culture: 'Ahom heritage; Assamese festivals.',
    food: 'Assamese meals, sweets.',
    tips: 'Hire local guide for history; carry water; combine with Majuli trip.',
    attractions: ['Sivadol','Rang Ghar','Talatal Ghar'],
    source: 'https://tourism.assam.gov.in/'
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
      ['destination', destId, 'Assam Tourism (official)', v.source, 'core_fields', today, 'Batch 4 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
