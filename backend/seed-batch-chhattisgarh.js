const { pool } = require('./config/database');

const data = {
  'chitrakote-waterfall': {
    short: 'India\'s widest waterfall on the Indravati River.',
    detail: 'Chitrakote Waterfall on the Indravati River is often called the Niagara of India, known for its horseshoe shape and width. It is most spectacular during and just after monsoon.',
    best: 'July to October (post-monsoon)',
    how: 'By road: from Jagdalpur (approx. 40 km). By rail: nearest Jagdalpur. By air: nearest Raipur/Jagdalpur. (Schedules: Pending Verification)',
    culture: 'Tribal Bastar culture; local festivals.',
    food: 'Local Bastar cuisine; limited options near falls.',
    tips: 'Avoid swimming in strong currents; carry rain gear; best views post-monsoon.',
    attractions: ['Chitrakote Falls','Indravati River View','Boating (seasonal)'],
    source: 'https://tourism.cgstate.gov.in/'
  },
  'jagdalpur': {
    short: 'Gateway to Bastar and Chitrakote Falls.',
    detail: 'Jagdalpur is the headquarters of Bastar district and gateway to Chitrakote Falls, Tirathgarh Falls and Kanger Valley National Park. It has a royal palace and tribal museum.',
    best: 'October to March',
    how: 'By road: from Raipur (approx. 300 km). By rail: Jagdalpur railway station. By air: nearest Raipur. (Schedules: Pending Verification)',
    culture: 'Bastar tribal heritage; Dussehra festival.',
    food: 'Bastar cuisine, mahua dishes, local snacks.',
    tips: 'Plan permits for tribal areas; carry cash; book accommodation early during festivals.',
    attractions: ['Bastar Palace','Anthropological Museum','Tirathgarh Falls (nearby)'],
    source: 'https://tourism.cgstate.gov.in/'
  },
  'kanger-valley-national-park': {
    short: 'National park with caves, waterfalls and biodiversity.',
    detail: 'Kanger Valley National Park near Jagdalpur is known for limestone caves (Kutumsar, Kailash), Tirathgarh Waterfall and diverse flora/fauna. It is a protected area in Bastar.',
    best: 'November to June',
    how: 'By road: from Jagdalpur (approx. 27 km). By rail: nearest Jagdalpur. By air: nearest Raipur. (Schedules: Pending Verification)',
    culture: 'Tribal communities in buffer zones.',
    food: 'Basic local fare; carry provisions.',
    tips: 'Caves may close in monsoon; hire guide; carry flashlight; permits required.',
    attractions: ['Kutumsar Caves','Tirathgarh Waterfall','Kailash Caves'],
    source: 'https://tourism.cgstate.gov.in/'
  },
  'mainpat': {
    short: 'Hill station in Surguja known as "Shimla of Chhattisgarh".',
    detail: 'Mainpat is a hill station in Surguja district, often called the Shimla of Chhattisgarh, known for Tibetan settlements, waterfalls and plateau landscapes.',
    best: 'October to March',
    how: 'By road: from Ambikapur (approx. 70 km). By rail: nearest Ambikapur. By air: nearest Raipur. (Schedules: Pending Verification)',
    culture: 'Tibetan refugee settlement culture; tribal communities.',
    food: 'Tibetan dishes, local fare.',
    tips: 'Carry warm clothing; limited facilities; plan fuel/food.',
    attractions: ['Tibetan Settlements','Tiger Point','Waterfalls'],
    source: 'https://tourism.cgstate.gov.in/'
  },
  'raipur': {
    short: 'Capital of Chhattisgarh with temples and urban parks.',
    detail: 'Raipur is the capital of Chhattisgarh, known for Mahant Ghasidas Museum, Nandan Van Zoo, and as a gateway to Bastar and other tourist regions.',
    best: 'October to March',
    how: 'By air: Swami Vivekananda Airport (RPR). By rail: Raipur Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Urban Chhattisgarhi culture; festivals.',
    food: 'Chhattisgarhi thali, fara, sweets.',
    tips: 'Hot summers; plan early starts; use registered transport.',
    attractions: ['Mahant Ghasidas Museum','Nandan Van Zoo','Vivekananda Sarovar'],
    source: 'https://tourism.cgstate.gov.in/'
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
      ['destination', destId, 'Chhattisgarh Tourism (official)', v.source, 'core_fields', today, 'Batch 7 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
