const { pool } = require('./config/database');

const data = {
  'humayun-tomb': {
    short: 'UNESCO World Heritage Mughal garden tomb.',
    detail: 'Humayun\'s Tomb is a UNESCO World Heritage Site and a precursor to the Taj Mahal, set in charbagh gardens. It houses the tomb of Emperor Humayun and other Mughal royals.',
    best: 'October to March',
    how: 'By road/metro: Nizamuddin area, Delhi; nearest metro JLN Stadium/Khan Market. By air: Delhi IGI Airport. By rail: Nizamuddin/Hazrat Nizamuddin station. (Schedules: Pending Verification)',
    culture: 'Mughal heritage and Indo-Islamic architecture.',
    food: 'Delhi street food, Mughlai cuisine nearby.',
    tips: 'Visit early morning; hire guide; carry water; photography allowed.',
    attractions: ['Main Tomb','Charbagh Gardens','Isa Khan\'s Tomb'],
    source: 'https://delhitourism.gov.in/'
  },
  'india-gate': {
    short: 'War memorial and iconic landmark on Rajpath.',
    detail: 'India Gate is a war memorial dedicated to soldiers of the British Indian Army who died in WWI. It is a central landmark on Kartavya Path (Rajpath) with an eternal flame (Amar Jawan Jyoti, now at National War Memorial).',
    best: 'October to March (evenings)',
    how: 'By road/metro: Central Delhi; nearest metro Central Secretariat. By air: Delhi IGI. By rail: New Delhi station. (Schedules: Pending Verification)',
    culture: 'National pride and public gathering space.',
    food: 'Street food and ice cream vendors nearby.',
    tips: 'Evening visits popular; beware traffic; combine with National War Memorial.',
    attractions: ['India Gate','National War Memorial','Kartavya Path'],
    source: 'https://delhitourism.gov.in/'
  },
  'lotus-temple': {
    short: 'Bahá\'í House of Worship shaped like a lotus.',
    detail: 'The Lotus Temple is a Bahá\'í House of Worship known for its lotus-shaped marble architecture and emphasis on meditation and unity of religions. It is open to all faiths.',
    best: 'October to March',
    how: 'By road/metro: Kalkaji, South Delhi; nearest metro Kalkaji Mandir. By air: Delhi IGI. By rail: New Delhi/Hazrat Nizamuddin. (Schedules: Pending Verification)',
    culture: 'Bahá\'í principles of unity and meditation.',
    food: 'Cafes nearby; South Delhi eateries.',
    tips: 'Silence inside; remove shoes; photography outside only; check timings.',
    attractions: ['Lotus Architecture','Meditation Hall','Gardens'],
    source: 'https://delhitourism.gov.in/'
  },
  'qutub-minar': {
    short: 'Tallest brick minaret and UNESCO World Heritage Site.',
    detail: 'Qutub Minar is a 73-metre tall brick minaret and UNESCO World Heritage Site in Mehrauli, part of the Qutub complex with the Iron Pillar and Alai Darwaza.',
    best: 'October to March',
    how: 'By road/metro: Mehrauli, South Delhi; nearest metro Qutub Minar. By air: Delhi IGI. By rail: New Delhi station. (Schedules: Pending Verification)',
    culture: 'Indo-Islamic architecture and Delhi Sultanate heritage.',
    food: 'Restaurants in Mehrauli/Saket.',
    tips: 'Visit early; hire guide; carry water; photography allowed.',
    attractions: ['Qutub Minar','Iron Pillar','Alai Darwaza'],
    source: 'https://delhitourism.gov.in/'
  },
  'red-fort': {
    short: 'Mughal fort and UNESCO World Heritage Site in Old Delhi.',
    detail: 'The Red Fort (Lal Qila) is a UNESCO World Heritage Site and 17th-century Mughal fort in Old Delhi, known for its red sandstone walls, Lahori Gate and sound-and-light show.',
    best: 'October to March',
    how: 'By road/metro: Old Delhi; nearest metro Lal Qila. By air: Delhi IGI. By rail: Old Delhi/New Delhi stations. (Schedules: Pending Verification)',
    culture: 'Mughal heritage; Independence Day celebrations.',
    food: 'Chandni Chowk street food (parathas, chaat).',
    tips: 'Visit early; combine with Chandni Chowk; check show timings; carry ID.',
    attractions: ['Lahori Gate','Diwan-i-Aam','Sound and Light Show'],
    source: 'https://delhitourism.gov.in/'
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
      ['destination', destId, 'Delhi Tourism (official)', v.source, 'core_fields', today, 'Batch 9 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
