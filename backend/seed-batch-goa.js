const { pool } = require('./config/database');

const data = {
  'baga-beach': {
    short: 'Popular North Goa beach known for water sports and nightlife.',
    detail: 'Baga Beach is one of North Goa\'s most popular beaches, known for water sports, shacks, and nightlife. It connects to Calangute Beach and is a hub for tourists.',
    best: 'November to February',
    how: 'By road: from Panaji (approx. 16 km). By rail: nearest Thivim. By air: Goa (Dabolim/Mopa) airports. (Schedules: Pending Verification)',
    culture: 'Tourism-driven coastal culture; nightlife and water sports.',
    food: 'Seafood, Goan curries, beach shack fare.',
    tips: 'Bargain for water sports; avoid swimming in rough seas; carry sunscreen.',
    attractions: ['Water Sports','Beach Shacks','Nightlife'],
    source: 'https://goatourism.gov.in/'
  },
  'calangute-beach': {
    short: 'Largest beach in North Goa, "Queen of Beaches".',
    detail: 'Calangute Beach, known as the Queen of Beaches, is the largest in North Goa. It offers water sports, shopping and a lively atmosphere, connecting to Baga.',
    best: 'November to February',
    how: 'By road: from Panaji (approx. 15 km). By rail: nearest Thivim. By air: Goa airports. (Schedules: Pending Verification)',
    culture: 'Tourism and fishing heritage.',
    food: 'Goan seafood, vindaloo, bebinca.',
    tips: 'Crowded in peak season; watch belongings; avoid monsoon swimming.',
    attractions: ['Water Sports','Shopping','Beach Walks'],
    source: 'https://goatourism.gov.in/'
  },
  'dudhsagar-falls': {
    short: 'Four-tiered waterfall on Goa-Karnataka border.',
    detail: 'Dudhsagar Falls is a four-tiered waterfall on the Mandovi River, located on the Goa-Karnataka border within Bhagwan Mahavir Wildlife Sanctuary. Best viewed post-monsoon.',
    best: 'June to September (monsoon/post-monsoon)',
    how: 'By road/jeep: from Castle Rock/Kulem (jeep safari). By rail: trains pass near falls (view from train). By air: nearest Goa airports. (Schedules: Pending Verification)',
    culture: 'Forest and wildlife sanctuary setting.',
    food: 'Basic local fare; carry snacks.',
    tips: 'Jeep safari booking required; leeches in monsoon; carry rain gear.',
    attractions: ['Dudhsagar Falls','Jeep Safari','Bhagwan Mahavir Sanctuary'],
    source: 'https://goatourism.gov.in/'
  },
  'old-goa': {
    short: 'UNESCO World Heritage churches and convents.',
    detail: 'Old Goa is a UNESCO World Heritage Site known for its churches and convents, including Basilica of Bom Jesus (St. Francis Xavier) and Se Cathedral. It was the Portuguese capital.',
    best: 'October to March',
    how: 'By road: from Panaji (approx. 10 km). By rail: nearest Karmali. By air: Goa airports. (Schedules: Pending Verification)',
    culture: 'Portuguese colonial and Christian heritage.',
    food: 'Goan and Portuguese-influenced cuisine.',
    tips: 'Dress modestly in churches; visit early; check mass timings.',
    attractions: ['Basilica of Bom Jesus','Se Cathedral','Church of St. Francis of Assisi'],
    source: 'https://goatourism.gov.in/'
  },
  'panaji': {
    short: 'Capital of Goa with Latin Quarter and riverfront.',
    detail: 'Panaji (Panjim) is the capital of Goa, known for the Latin Quarter (Fontainhas), Immaculate Conception Church, Mandovi riverfront and casinos. It blends Portuguese and Indian culture.',
    best: 'October to March',
    how: 'By road: central Goa. By rail: nearest Thivim/Karmali. By air: Goa airports. (Schedules: Pending Verification)',
    culture: 'Portuguese-Goan (Konkani) culture; Latin Quarter heritage.',
    food: 'Goan seafood, vindaloo, bebinca, feni.',
    tips: 'Walk Fontainhas; evening riverfront; carry cash for small vendors.',
    attractions: ['Fontainhas','Immaculate Conception Church','Mandovi Riverfront'],
    source: 'https://goatourism.gov.in/'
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
      ['destination', destId, 'Goa Tourism (official)', v.source, 'core_fields', today, 'Batch 10 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
