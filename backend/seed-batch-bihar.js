const { pool } = require('./config/database');

const data = {
  'bodh-gaya': {
    short: 'Buddhist pilgrimage site where Buddha attained enlightenment.',
    detail: 'Bodh Gaya is a UNESCO World Heritage Site and the place where Siddhartha Gautama attained enlightenment under the Bodhi Tree. The Mahabodhi Temple complex is the focal point, with monasteries built by several Buddhist nations.',
    best: 'October to March',
    how: 'By air: Gaya Airport (GAY) or Patna. By rail: Gaya Junction. By road: connected via NH. (Schedules: Pending Verification)',
    culture: 'International Buddhist pilgrimage culture; monasteries from multiple countries.',
    food: 'Vegetarian meals, Tibetan/Thai dishes near monasteries, local Bihari fare.',
    tips: 'Dress modestly; remove footwear in temple; book accommodation during peak pilgrimage.',
    attractions: ['Mahabodhi Temple','Bodhi Tree','Great Buddha Statue'],
    source: 'https://tourism.bihar.gov.in/'
  },
  'nalanda': {
    short: 'Ancient university ruins and UNESCO World Heritage Site.',
    detail: 'Nalanda was an ancient centre of learning and is now a UNESCO World Heritage Site with extensive ruins of monasteries and temples. The Nalanda Archaeological Museum is nearby.',
    best: 'October to March',
    how: 'By road: from Patna (approx. 90 km) via NH. By rail: nearest Rajgir/Nalanda. By air: nearest Patna. (Schedules: Pending Verification)',
    culture: 'Historic Buddhist and Jain learning centre heritage.',
    food: 'Local Bihari meals; limited options near site.',
    tips: 'Hire guide for ruins; carry water; combine with Rajgir.',
    attractions: ['Nalanda Ruins','Nalanda Museum','Xuanzang Memorial'],
    source: 'https://tourism.bihar.gov.in/'
  },
  'patna': {
    short: 'Capital of Bihar on the Ganges with ancient and modern heritage.',
    detail: 'Patna (ancient Pataliputra) is the capital of Bihar, situated on the Ganges. Attractions include Patna Sahib Gurudwara, Golghar, Patna Museum and nearby Kumhrar excavations.',
    best: 'October to March',
    how: 'By air: Jay Prakash Narayan Airport (PAT). By rail: Patna Junction (major hub). By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Blend of Mauryan/Gupta heritage and modern urban life.',
    food: 'Litti chokha, sattu, Bihari thali, sweets.',
    tips: 'Avoid summer heat; plan traffic; use registered transport.',
    attractions: ['Patna Sahib','Golghar','Patna Museum'],
    source: 'https://tourism.bihar.gov.in/'
  },
  'rajgir': {
    short: 'Historic city with hot springs and ropeway to Vishwa Shanti Stupa.',
    detail: 'Rajgir is an ancient city associated with Buddha and Mahavira, known for hot springs, the Vishwa Shanti Stupa (via ropeway), and surrounding hills. It is close to Nalanda.',
    best: 'October to March',
    how: 'By road: from Patna (approx. 100 km). By rail: Rajgir railway station. By air: nearest Patna/Gaya. (Schedules: Pending Verification)',
    culture: 'Buddhist and Jain pilgrimage traditions.',
    food: 'Local vegetarian meals; limited options.',
    tips: 'Try hot springs; carry water for hill walks; combine with Nalanda.',
    attractions: ['Vishwa Shanti Stupa','Hot Springs','Venuvana'],
    source: 'https://tourism.bihar.gov.in/'
  },
  'vaishali': {
    short: 'Ancient city and Buddhist/Jain pilgrimage site.',
    detail: 'Vaishali is an ancient city and important Buddhist and Jain site, associated with the second Buddhist council and Mahavira\'s birth. It features the Ashoka Pillar and stupas.',
    best: 'October to March',
    how: 'By road: from Patna (approx. 55 km). By rail: nearest Hajipur. By air: nearest Patna. (Schedules: Pending Verification)',
    culture: 'Ancient republican (Vaishali) heritage; Buddhist/Jain traditions.',
    food: 'Local Bihari meals; limited options.',
    tips: 'Carry water; combine with Patna day trip; hire guide.',
    attractions: ['Ashoka Pillar','Buddha Stupa','Abhishek Pushkarini'],
    source: 'https://tourism.bihar.gov.in/'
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
      ['destination', destId, 'Bihar Tourism (official)', v.source, 'core_fields', today, 'Batch 5 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
