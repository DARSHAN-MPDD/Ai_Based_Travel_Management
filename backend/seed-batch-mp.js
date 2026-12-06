const { pool } = require('./config/database');

const data = {
  'bandhavgarh': {
    short: 'Tiger reserve with high tiger density.',
    detail: 'Bandhavgarh National Park is known for its high tiger density, ancient fort ruins and diverse wildlife. Jeep safaris are popular.',
    best: 'October to June (closed in monsoon)',
    how: 'By road: from Umaria (approx. 35 km). By rail: nearest Umaria/Katni. By air: nearest Jabalpur. (Schedules: Pending Verification)',
    culture: 'Forest and tribal heritage.',
    food: 'Local fare; carry snacks.',
    tips: 'Book safari in advance; carry binoculars; follow park rules.',
    attractions: ['Tiger Safari','Bandhavgarh Fort','Shesh Shaiya'],
    source: 'https://www.mptourism.com/'
  },
  'khajuraho': {
    short: 'UNESCO World Heritage temples with erotic sculptures.',
    detail: 'Khajuraho is a UNESCO World Heritage Site known for its medieval Hindu and Jain temples with intricate sculptures, including erotic art. It hosts a dance festival.',
    best: 'October to March',
    how: 'By air: Khajuraho Airport (HJR). By rail: Khajuraho station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Chandela dynasty heritage; classical dance festival.',
    food: 'Local Bundeli cuisine.',
    tips: 'Hire guide; visit light-and-sound show; carry water.',
    attractions: ['Western Group of Temples','Kandariya Mahadeva Temple','Dance Festival'],
    source: 'https://www.mptourism.com/'
  },
  'orchha': {
    short: 'Medieval town with palaces and temples on Betwa River.',
    detail: 'Orchha is a medieval town on the Betwa River known for Jahangir Mahal, Raj Mahal, Ram Raja Temple and cenotaphs (chhatris).',
    best: 'October to March',
    how: 'By road: from Jhansi (approx. 15 km). By rail: nearest Jhansi. By air: nearest Gwalior/Khajuraho. (Schedules: Pending Verification)',
    culture: 'Bundela Rajput heritage.',
    food: 'Local cuisine; limited options.',
    tips: 'Visit at sunset for cenotaphs; carry water; hire guide.',
    attractions: ['Jahangir Mahal','Ram Raja Temple','Chhatris'],
    source: 'https://www.mptourism.com/'
  },
  'pachmarhi': {
    short: 'Hill station in Satpura with caves and waterfalls.',
    detail: 'Pachmarhi is the only hill station of Madhya Pradesh, located in the Satpura range, known for caves (Pandava), waterfalls (Bee Falls) and viewpoints.',
    best: 'October to June',
    how: 'By road: from Pipariya (approx. 50 km). By rail: nearest Pipariya. By air: nearest Bhopal/Jabalpur. (Schedules: Pending Verification)',
    culture: 'Hill station and tribal heritage.',
    food: 'Local fare; carry snacks.',
    tips: 'Carry warm clothing; book gypsy for sightseeing; check forest permits.',
    attractions: ['Bee Falls','Pandava Caves','Dhoopgarh'],
    source: 'https://www.mptourism.com/'
  },
  'ujjain': {
    short: 'Ancient city on Shipra River and one of seven sacred cities.',
    detail: 'Ujjain is one of the seven sacred cities (Sapta Puri) and a Jyotirlinga site (Mahakaleshwar). It hosts the Kumbh Mela (Simhastha) on the Shipra River.',
    best: 'October to March',
    how: 'By air: nearest Indore (IDR). By rail: Ujjain Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage; Kumbh traditions.',
    food: 'Prasad, poha, local snacks.',
    tips: 'Attend Bhasma Aarti (early morning); book in advance during Mela; dress modestly.',
    attractions: ['Mahakaleshwar Temple','Kumbh Mela Site','Vedh Shala'],
    source: 'https://www.mptourism.com/'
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
      ['destination', destId, 'MP Tourism (official)', v.source, 'core_fields', today, 'Batch 19 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
