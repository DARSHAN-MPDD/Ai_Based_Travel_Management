const { pool } = require('./config/database');

const data = {
  'ajanta-ellora': {
    short: 'UNESCO World Heritage rock-cut caves.',
    detail: 'Ajanta and Ellora Caves near Aurangabad are UNESCO World Heritage Sites, featuring Buddhist, Hindu and Jain rock-cut caves with paintings and sculptures.',
    best: 'October to March',
    how: 'By road: from Aurangabad (Ajanta ~100 km, Ellora ~30 km). By air: Aurangabad Airport (IXU). By rail: Aurangabad station. (Schedules: Pending Verification)',
    culture: 'Ancient Buddhist/Hindu/Jain heritage.',
    food: 'Local Maharashtrian cuisine; carry snacks.',
    tips: 'Hire guide; carry water; visit early; photography restrictions in caves.',
    attractions: ['Ajanta Caves','Ellora Caves','Kailasa Temple'],
    source: 'https://www.maharashtratourism.gov.in/'
  },
  'lonavala': {
    short: 'Hill station between Mumbai and Pune.',
    detail: 'Lonavala is a popular hill station between Mumbai and Pune, known for Bhushi Dam, Tiger\'s Leap, Karla/Bhaja caves and chikki.',
    best: 'June to September (monsoon); October to February',
    how: 'By road: Mumbai-Pune Expressway. By rail: Lonavala station. By air: nearest Mumbai/Pune. (Schedules: Pending Verification)',
    culture: 'Weekend getaway culture.',
    food: 'Chikki, vada pav, Maharashtrian snacks.',
    tips: 'Avoid monsoon weekends (crowded); carry rain gear; check traffic.',
    attractions: ['Bhushi Dam','Tiger\'s Leap','Karla Caves'],
    source: 'https://www.maharashtratourism.gov.in/'
  },
  'mahabaleshwar': {
    short: 'Hill station with viewpoints and strawberries.',
    detail: 'Mahabaleshwar is a hill station in the Western Ghats, known for viewpoints (Arthur\'s Seat), Venna Lake, strawberries and ancient temples.',
    best: 'October to June',
    how: 'By road: from Pune (approx. 120 km). By rail: nearest Satara. By air: nearest Pune. (Schedules: Pending Verification)',
    culture: 'Hill station and strawberry farming.',
    food: 'Strawberries and cream, Maharashtrian thali.',
    tips: 'Carry warm clothing; book in advance; check road conditions.',
    attractions: ['Arthur\'s Seat','Venna Lake','Pratapgad (nearby)'],
    source: 'https://www.maharashtratourism.gov.in/'
  },
  'mumbai': {
    short: 'Financial capital with Gateway of India and Marine Drive.',
    detail: 'Mumbai is India\'s financial capital, known for Gateway of India, Marine Drive, Elephanta Caves, CST and Bollywood. It is a vibrant metropolis.',
    best: 'November to February',
    how: 'By air: Chhatrapati Shivaji Maharaj International Airport (BOM). By rail: CST/Mumbai Central. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Cosmopolitan; film industry; street culture.',
    food: 'Vada pav, pav bhaji, seafood, street food.',
    tips: 'Use local trains; avoid peak hours; carry water; beware monsoon flooding.',
    attractions: ['Gateway of India','Marine Drive','Elephanta Caves'],
    source: 'https://www.maharashtratourism.gov.in/'
  },
  'pune': {
    short: 'Cultural capital with forts and educational institutions.',
    detail: 'Pune is known as the cultural capital of Maharashtra, with Shaniwar Wada, Aga Khan Palace, Osho Ashram and proximity to hill forts. It has a pleasant climate.',
    best: 'October to March',
    how: 'By air: Pune Airport (PNQ). By rail: Pune Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Maratha heritage; educational hub.',
    food: 'Misal pav, vada pav, Maharashtrian thali.',
    tips: 'Avoid peak traffic; carry water; visit forts early.',
    attractions: ['Shaniwar Wada','Aga Khan Palace','Sinhagad Fort (nearby)'],
    source: 'https://www.maharashtratourism.gov.in/'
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
      ['destination', destId, 'Maharashtra Tourism (official)', v.source, 'core_fields', today, 'Batch 20 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
