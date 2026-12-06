const { pool } = require('./config/database');

const data = {
  'baratang-island': {
    short: 'Limestone caves, mangrove creeks and mud volcanoes in Middle Andaman.',
    detail: 'Baratang Island lies between South and Middle Andaman and is known for its limestone caves, mangrove creek boat rides and India\'s only mud volcano. Access is via a convoy through the Jarawa tribal reserve; permits and timings apply.',
    best: 'October to May',
    how: 'By road: convoy from Port Blair via NH4 (approx. 100 km) with permit; ferry crossing at Middle Strait. By air: nearest airport is Veer Savarkar International Airport, Port Blair. By sea: inter-island ferries operate from Port Blair. (Exact schedules: Pending Verification)',
    culture: 'Influenced by settler communities from mainland India; tribal Jarawa reserve borders the route—visitors must follow convoy rules and not interact with tribal communities.',
    food: 'Seafood, coconut-based curries, rice and simple island fare; limited restaurants—carry snacks/water.',
    tips: 'Start early for convoy; carry ID and permit; no photography of tribal people; mobile network limited; carry cash.',
    attractions: ['Limestone Caves','Mud Volcano','Mangrove Creek Boat Ride'],
    source: 'https://www.andamantourism.gov.in/'
  },
  'havelock-island': {
    short: 'Famous for Radhanagar Beach and scuba diving in the Andamans.',
    detail: 'Havelock Island (Swaraj Dweep) is one of the most popular islands in the Andaman archipelago, renowned for Radhanagar Beach (Beach No. 7), Elephant Beach snorkelling and scuba diving. It offers clear waters, coral reefs and eco-resorts.',
    best: 'October to May (avoid monsoon June–September)',
    how: 'By sea: ferries and private speedboats from Port Blair (approx. 2-4 hours). By air: nearest airport Port Blair; helicopter services operate seasonally. (Schedules: Pending Verification)',
    culture: 'Cosmopolitan island culture with mainland settlers; tourism-focused economy.',
    food: 'Seafood, continental and Indian cuisine at beach shacks and resorts.',
    tips: 'Book ferries in advance in peak season; carry reef-safe sunscreen; respect marine protected areas; cash preferred on smaller islands.',
    attractions: ['Radhanagar Beach','Elephant Beach','Kalapathar Beach'],
    source: 'https://www.andamantourism.gov.in/'
  },
  'neil-island': {
    short: 'Quiet island with natural rock bridge and serene beaches.',
    detail: 'Neil Island (Shaheed Dweep) is a smaller, quieter island known for Bharatpur, Laxmanpur and Sitapur beaches and the natural rock bridge (Howrah Bridge). It is popular for laid-back stays and snorkelling.',
    best: 'October to May',
    how: 'By sea: ferry from Port Blair (approx. 2 hours) and from Havelock. By air: nearest airport Port Blair. (Schedules: Pending Verification)',
    culture: 'Small island community with agriculture and fishing alongside tourism.',
    food: 'Seafood, rice, coconut dishes; limited dining options.',
    tips: 'Rent a bicycle to explore; tide timings matter for rock bridge; carry cash; limited ATMs.',
    attractions: ['Bharatpur Beach','Laxmanpur Beach','Natural Bridge (Howrah Bridge)'],
    source: 'https://www.andamantourism.gov.in/'
  },
  'port-blair': {
    short: 'Capital of Andaman and Nicobar Islands and gateway to the archipelago.',
    detail: 'Port Blair is the capital and entry point of the Andaman and Nicobar Islands, home to the Cellular Jail (Kala Pani), Corbyn\'s Cove Beach, Chidiya Tapu and the Anthropological Museum. It connects to other islands by ferry and air.',
    best: 'October to May',
    how: 'By air: Veer Savarkar International Airport (IXZ) with flights from Chennai, Kolkata, Delhi, Bengaluru. By sea: passenger ships from Chennai, Kolkata and Visakhapatnam (schedules: Pending Verification).',
    culture: 'Mix of settler communities, tribal heritage (Anthropological Museum), and colonial history.',
    food: 'Seafood, South Indian and North Indian cuisine; local bakeries.',
    tips: 'Book Cellular Jail light-and-sound show; carry ID for permits; plan island transfers in advance.',
    attractions: ['Cellular Jail','Corbyn\'s Cove Beach','Chidiya Tapu','Anthropological Museum'],
    source: 'https://www.andamantourism.gov.in/'
  },
  'ross-island': {
    short: 'Historic ruins of British administrative headquarters near Port Blair.',
    detail: 'Ross Island (Netaji Subhas Chandra Bose Dweep) was the British administrative headquarters in the Andamans until 1941. It features ruins of churches, barracks and a bakery, plus deer and peacocks. Accessible by short boat ride from Port Blair.',
    best: 'October to May',
    how: 'By sea: short boat ride from Aberdeen Jetty, Port Blair (approx. 15-20 minutes). By air: nearest airport Port Blair. (Schedules: Pending Verification)',
    culture: 'Colonial-era heritage site; now maintained as a tourist attraction with light-and-sound show.',
    food: 'No major dining on island; eat in Port Blair before visit.',
    tips: 'Carry water; follow designated paths; photography allowed; check boat timings for return.',
    attractions: ['British Ruins','Church Remains','Light and Sound Show'],
    source: 'https://www.andamantourism.gov.in/'
  }
};

(async () => {
  const c = await pool.getConnection();
  const today = new Date().toISOString().slice(0,10);
  for (const [slug, v] of Object.entries(data)) {
    const [rows] = await c.execute('SELECT id,state_id FROM destinations WHERE slug=?', [slug]);
    if (!rows.length) { console.log('not found', slug); continue; }
    const destId = rows[0].id;
    const stateId = rows[0].state_id;
    await c.execute(`UPDATE destinations SET
      short_description=?, detailed_description=?, best_time=?, how_to_reach=?, local_culture=?, famous_food=?, travel_tips=?
      WHERE id=?`,
      [v.short, v.detail, v.best, v.how, v.culture, v.food, v.tips, destId]);
    // attractions: insert if none
    const [atts] = await c.execute('SELECT COUNT(*) c FROM attractions WHERE destination_id=?', [destId]);
    if (atts[0].c === 0) {
      for (const a of v.attractions) {
        await c.execute('INSERT INTO attractions (destination_id, name, description) VALUES (?,?,?)', [destId, a, 'Pending Verification']);
      }
    }
    // verification record
    await c.execute(`INSERT INTO content_verification (entity_type, entity_id, source_name, source_url, field_name, verified_at, notes)
      VALUES (?,?,?,?,?,?,?)`,
      ['destination', destId, 'Andaman Tourism (official)', v.source, 'core_fields', today, 'Batch 1 enrichment; transport schedules marked Pending Verification']);
    // state slug for nav check
    console.log('updated', slug, 'state_id', stateId);
  }
  c.release();
  process.exit(0);
})();
