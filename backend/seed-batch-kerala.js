const { pool } = require('./config/database');

const data = {
  'alleppey': {
    short: 'Backwater hub with houseboats and canals.',
    detail: 'Alleppey (Alappuzha) is known as the Venice of the East for its backwaters, houseboat cruises and canals. It is a major centre for coir industry and Nehru Trophy Boat Race.',
    best: 'October to March (boat race in August)',
    how: 'By rail: Alappuzha station. By road: from Kochi (approx. 55 km). By air: nearest Kochi (COK). (Schedules: Pending Verification)',
    culture: 'Backwater life; boat race traditions.',
    food: 'Kerala sadya, seafood, toddy.',
    tips: 'Book houseboats in advance; check inclusions; carry mosquito repellent.',
    attractions: ['Backwater Cruise','Nehru Trophy Boat Race','Alappuzha Beach'],
    source: 'https://www.keralatourism.org/'
  },
  'kochi': {
    short: 'Port city with Chinese fishing nets and colonial heritage.',
    detail: 'Kochi (Cochin) is a major port city known for Chinese fishing nets, Fort Kochi colonial heritage, Mattancherry Palace and backwater cruises.',
    best: 'October to March',
    how: 'By air: Cochin International Airport (COK). By rail: Ernakulam Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Cosmopolitan with Portuguese, Dutch, British and Jewish heritage.',
    food: 'Seafood, appam, Kerala sadya.',
    tips: 'Use ferries between islands; book Fort Kochi stays early; carry umbrella in monsoon.',
    attractions: ['Chinese Fishing Nets','Fort Kochi','Mattancherry Palace'],
    source: 'https://www.keralatourism.org/'
  },
  'munnar': {
    short: 'Hill station with tea plantations and Eravikulam.',
    detail: 'Munnar is a hill station in the Western Ghats, famous for tea plantations, Eravikulam National Park (Nilgiri tahr) and cool climate.',
    best: 'September to March',
    how: 'By road: from Kochi (approx. 130 km). By rail: nearest Aluva/Ernakulam. By air: Kochi (COK). (Schedules: Pending Verification)',
    culture: 'Plantation culture; tea heritage.',
    food: 'Kerala meals, tea, homemade chocolates.',
    tips: 'Carry warm clothing; book Eravikulam tickets; check road conditions.',
    attractions: ['Tea Plantations','Eravikulam National Park','Mattupetty Dam'],
    source: 'https://www.keralatourism.org/'
  },
  'varkala': {
    short: 'Cliff beach with natural springs and temples.',
    detail: 'Varkala is a coastal town known for its cliff beach, Papanasam (holy dip), Sivagiri Mutt and natural springs. It offers a relaxed vibe.',
    best: 'October to March',
    how: 'By rail: Varkala Sivagiri station. By road: from Thiruvananthapuram (approx. 40 km). By air: Trivandrum Airport. (Schedules: Pending Verification)',
    culture: 'Spiritual and beach culture.',
    food: 'Seafood, Kerala cuisine, cafes.',
    tips: 'Cliff path can be slippery; avoid swimming in strong currents; carry sunscreen.',
    attractions: ['Varkala Cliff','Papanasam Beach','Sivagiri Mutt'],
    source: 'https://www.keralatourism.org/'
  },
  'wayanad': {
    short: 'Hill district with forests, waterfalls and caves.',
    detail: 'Wayanad is a hill district known for Edakkal Caves, Soochipara Falls, wildlife sanctuary and spice plantations. It offers trekking and nature experiences.',
    best: 'October to May',
    how: 'By road: from Kozhikode (approx. 85 km). By rail: nearest Kozhikode. By air: Calicut (CCJ) or Kannur. (Schedules: Pending Verification)',
    culture: 'Tribal heritage; spice plantations.',
    food: 'Kerala meals, tribal cuisine.',
    tips: 'Carry warm clothing; book safaris; check monsoon road conditions.',
    attractions: ['Edakkal Caves','Soochipara Falls','Wayanad Wildlife Sanctuary'],
    source: 'https://www.keralatourism.org/'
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
      ['destination', destId, 'Kerala Tourism (official)', v.source, 'core_fields', today, 'Batch 16 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
