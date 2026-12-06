const { pool } = require('./config/database');

const data = {
  'ahmedabad': {
    short: 'UNESCO World Heritage city with Sabarmati Ashram and old city.',
    detail: 'Ahmedabad is a UNESCO World Heritage City known for Sabarmati Ashram, the old walled city, Adalaj Stepwell and textile heritage. It blends history, architecture and commerce.',
    best: 'November to February',
    how: 'By air: Sardar Vallabhbhai Patel International Airport (AMD). By rail: Ahmedabad Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Gujarati culture, textile and trade heritage, festivals like Navratri.',
    food: 'Gujarati thali, dhokla, fafda-jalebi, street food.',
    tips: 'Visit old city on foot; carry water; avoid peak summer.',
    attractions: ['Sabarmati Ashram','Adalaj Stepwell','Sidi Saiyyed Mosque'],
    source: 'https://www.gujarattourism.com/'
  },
  'dwarka': {
    short: 'Ancient pilgrimage city and one of Char Dham.',
    detail: 'Dwarka is one of the Char Dham pilgrimage sites, associated with Lord Krishna. The Dwarkadhish Temple and Bet Dwarka island are key attractions.',
    best: 'October to March',
    how: 'By air: Jamnagar Airport (nearest). By rail: Dwarka railway station. By road: from Jamnagar/Rajkot. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage traditions; Krishna devotion.',
    food: 'Vegetarian Gujarati meals; prasad.',
    tips: 'Dress modestly; book darshan; carry ID; check ferry to Bet Dwarka.',
    attractions: ['Dwarkadhish Temple','Bet Dwarka','Rukmini Devi Temple'],
    source: 'https://www.gujarattourism.com/'
  },
  'gir-national-park': {
    short: 'Only natural habitat of Asiatic lions.',
    detail: 'Gir National Park is the only natural habitat of the Asiatic lion, located in Saurashtra. It offers jeep safaris and rich biodiversity.',
    best: 'December to March (park closed mid-June to mid-October)',
    how: 'By road: from Junagadh/Veraval. By rail: nearest Junagadh/Veraval. By air: nearest Diu/Rajkot. (Schedules: Pending Verification)',
    culture: 'Maldhari pastoral communities; conservation heritage.',
    food: 'Local Gujarati meals; carry snacks for safari.',
    tips: 'Book safari permits in advance; follow park rules; carry binoculars.',
    attractions: ['Asiatic Lion Safari','Kamleshwar Dam','Crocodile Breeding Centre'],
    source: 'https://www.gujarattourism.com/'
  },
  'rann-of-kutch': {
    short: 'White salt desert and Rann Utsav festival.',
    detail: 'The Great Rann of Kutch is a vast white salt desert, famous for the Rann Utsav festival (Nov-Feb). It offers cultural performances, handicrafts and moonlit landscapes.',
    best: 'November to February (Rann Utsav)',
    how: 'By road: from Bhuj (approx. 80 km) to Dhordo. By rail: nearest Bhuj. By air: Bhuj Airport. (Schedules: Pending Verification)',
    culture: 'Kutchi tribal art, handicrafts and folk performances.',
    food: 'Kutchi cuisine; festival food stalls.',
    tips: 'Permits required for Rann; book Utsav tents early; carry warm clothing at night.',
    attractions: ['White Rann','Rann Utsav','Kala Dungar'],
    source: 'https://www.gujarattourism.com/'
  },
  'somnath': {
    short: 'Jyotirlinga temple on the Arabian Sea coast.',
    detail: 'Somnath Temple is one of the twelve Jyotirlinga shrines of Lord Shiva, located on the Arabian Sea coast. It has a rich history of destruction and reconstruction.',
    best: 'October to March',
    how: 'By road: from Veraval (7 km). By rail: nearest Veraval. By air: nearest Diu/Rajkot. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage; temple reconstruction heritage.',
    food: 'Vegetarian meals; prasad.',
    tips: 'Attend evening aarti; dress modestly; photography restrictions.',
    attractions: ['Somnath Temple','Triveni Sangam','Sound and Light Show'],
    source: 'https://www.gujarattourism.com/'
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
      ['destination', destId, 'Gujarat Tourism (official)', v.source, 'core_fields', today, 'Batch 11 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
