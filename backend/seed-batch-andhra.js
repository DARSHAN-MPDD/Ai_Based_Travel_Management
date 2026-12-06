const { pool } = require('./config/database');

const data = {
  'araku-valley': {
    short: 'Hill station in the Eastern Ghats known for coffee plantations and tribal culture.',
    detail: 'Araku Valley is a hill station in the Eastern Ghats of Andhra Pradesh, famous for coffee plantations, tribal museums and scenic train journey through tunnels and bridges. It is a popular weekend getaway from Visakhapatnam.',
    best: 'October to March',
    how: 'By road: approx. 120 km from Visakhapatnam via NH. By rail: Vistadome/express trains from Visakhapatnam through Eastern Ghats. By air: nearest airport Visakhapatnam. (Schedules: Pending Verification)',
    culture: 'Tribal communities (Adivasi) with distinct traditions; coffee cultivation heritage.',
    food: 'Bamboo chicken (bongulo chicken), local tribal cuisine, coffee.',
    tips: 'Book Vistadome train in advance; carry warm clothing in winter; limited ATMs.',
    attractions: ['Coffee Plantations','Tribal Museum','Borra Caves (nearby)'],
    source: 'https://tourism.ap.gov.in/'
  },
  'gandikota': {
    short: 'The Grand Canyon of India with Penna river gorge.',
    detail: 'Gandikota is a village in Kadapa district famous for its dramatic gorge on the Penna River, often called the Grand Canyon of India. It features a 13th-century fort, temples and a mosque.',
    best: 'October to February',
    how: 'By road: approx. 300 km from Hyderabad / 15 km from Jammalamadugu. By rail: nearest station Jammalamadugu/Yerraguntla. By air: nearest airport Kadapa/Rajampet (Pending Verification).',
    culture: 'Historic fort town with blend of Hindu and Islamic architecture.',
    food: 'Andhra meals, local vegetarian fare; limited options near site.',
    tips: 'Carry water and sun protection; limited accommodation—book in advance; sunrise/sunset views best.',
    attractions: ['Gandikota Fort','Penna River Gorge','Madhavaraya Temple'],
    source: 'https://tourism.ap.gov.in/'
  },
  'tirupati': {
    short: 'Pilgrimage city home to Sri Venkateswara Temple on Tirumala hills.',
    detail: 'Tirupati is one of the most visited pilgrimage cities in the world, centred on the Sri Venkateswara Temple atop Tirumala hills. The city also has Chandragiri Fort and Talakona waterfalls nearby.',
    best: 'September to February (avoid peak summer)',
    how: 'By air: Tirupati Airport (TIR). By rail: Tirupati railway station (major junction). By road: well connected via NH; APSRTC buses. (Schedules: Pending Verification)',
    culture: 'Deeply religious city with temple traditions and prasadam (laddu) culture.',
    food: 'Temple prasadam, Andhra vegetarian meals, tiffins.',
    tips: 'Book darshan slots online; follow dress code; avoid peak festival crowds; carry ID.',
    attractions: ['Sri Venkateswara Temple','Chandragiri Fort','Talakona Waterfalls'],
    source: 'https://tourism.ap.gov.in/'
  },
  'vijayawada': {
    short: 'Major city on Krishna River with Kanaka Durga Temple.',
    detail: 'Vijayawada is a major commercial city on the banks of the Krishna River, known for the Kanaka Durga Temple on Indrakeeladri hill, Prakasam Barrage and nearby Undavalli Caves.',
    best: 'October to March',
    how: 'By air: Vijayawada Airport (VGA). By rail: Vijayawada Junction (major hub). By road: NH16 connectivity. (Schedules: Pending Verification)',
    culture: 'Telugu culture, riverine traditions and temple festivals.',
    food: 'Andhra spicy cuisine, pulihora, sweets.',
    tips: 'Visit early morning for temple; beware summer heat; traffic congestion in city centre.',
    attractions: ['Kanaka Durga Temple','Prakasam Barrage','Undavalli Caves'],
    source: 'https://tourism.ap.gov.in/'
  },
  'visakhapatnam': {
    short: 'Port city with beaches, Araku nearby and naval heritage.',
    detail: 'Visakhapatnam (Vizag) is a coastal port city known for RK Beach, Kailasagiri, Submarine Museum and as gateway to Araku Valley. It blends beaches, hills and industrial harbour.',
    best: 'October to March',
    how: 'By air: Visakhapatnam Airport (VTZ). By rail: Visakhapatnam Junction. By road: NH16 coastal highway. (Schedules: Pending Verification)',
    culture: 'Coastal Andhra culture with fishing communities and naval presence.',
    food: 'Seafood, Andhra meals, street snacks on beaches.',
    tips: 'Avoid swimming in rough seas; check cyclone advisories; carry sunscreen.',
    attractions: ['RK Beach','Kailasagiri','INS Kurusura Submarine Museum'],
    source: 'https://tourism.ap.gov.in/'
  }
};

(async () => {
  const c = await pool.getConnection();
  const today = new Date().toISOString().slice(0,10);
  for (const [slug, v] of Object.entries(data)) {
    const [rows] = await c.execute('SELECT id,state_id FROM destinations WHERE slug=?', [slug]);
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
      ['destination', destId, 'Andhra Pradesh Tourism (official)', v.source, 'core_fields', today, 'Batch 2 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
