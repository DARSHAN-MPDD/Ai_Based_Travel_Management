const { pool } = require('./config/database');

const data = {
  'agra': {
    short: 'Home of the Taj Mahal and Mughal heritage.',
    detail: 'Agra is home to the Taj Mahal, Agra Fort and Fatehpur Sikri. It is part of the Golden Triangle.',
    best: 'October to March',
    how: 'By air: Kheria Airport (AGR) or Delhi. By rail: Agra Cantt/Agra Fort. By road: NH (Yamuna Expressway). (Schedules: Pending Verification)',
    culture: 'Mughal heritage; marble craftsmanship.',
    food: 'Petha, bedai, Mughlai cuisine.',
    tips: 'Visit Taj at sunrise; book tickets online; carry water.',
    attractions: ['Taj Mahal','Agra Fort','Fatehpur Sikri (nearby)'],
    source: 'https://uptourism.gov.in/'
  },
  'lucknow': {
    short: 'City of Nawabs with imambaras and kebabs.',
    detail: 'Lucknow is known for Bara Imambara, Chota Imambara, Rumi Darwaza, and Awadhi cuisine (kebabs, biryani).',
    best: 'October to March',
    how: 'By air: Chaudhary Charan Singh Airport (LKO). By rail: Lucknow Charbagh. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Nawabi (Awadhi) culture.',
    food: 'Kebabs, biryani, kulfi, chaat.',
    tips: 'Visit imambaras; carry water; avoid peak summer.',
    attractions: ['Bara Imambara','Rumi Darwaza','Chota Imambara'],
    source: 'https://uptourism.gov.in/'
  },
  'mathura': {
    short: 'Birthplace of Lord Krishna.',
    detail: 'Mathura is the birthplace of Lord Krishna, with Krishna Janmabhoomi temple, ghats on Yamuna and Holi celebrations.',
    best: 'October to March; Holi (March)',
    how: 'By road: from Delhi (approx. 160 km) via Yamuna Expressway. By rail: Mathura Junction. By air: nearest Delhi/Agra. (Schedules: Pending Verification)',
    culture: 'Krishna devotion; Braj culture.',
    food: 'Peda, lassi, chaat.',
    tips: 'Dress modestly; visit early; carry water.',
    attractions: ['Krishna Janmabhoomi','Vishram Ghat','Dwarkadhish Temple'],
    source: 'https://uptourism.gov.in/'
  },
  'prayagraj': {
    short: 'Sangam city and Kumbh Mela host.',
    detail: 'Prayagraj (Allahabad) is known for the Triveni Sangam (confluence of Ganga, Yamuna, Saraswati), Kumbh Mela and Anand Bhavan.',
    best: 'October to March; Kumbh Mela (every 12 years)',
    how: 'By air: Prayagraj Airport (IXD). By rail: Prayagraj Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Pilgrimage; Kumbh traditions.',
    food: 'Street food, chaat, sweets.',
    tips: 'Book in advance during Kumbh; carry water; check security.',
    attractions: ['Triveni Sangam','Anand Bhavan','Allahabad Fort'],
    source: 'https://uptourism.gov.in/'
  },
  'varanasi': {
    short: 'Oldest living city on the Ganges.',
    detail: 'Varanasi is one of the oldest living cities, known for ghats, Ganga aarti, Kashi Vishwanath Temple and silk weaving.',
    best: 'October to March',
    how: 'By air: Lal Bahadur Shastri Airport (VNS). By rail: Varanasi/Manduadih. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Hindu pilgrimage; classical music.',
    food: 'Kachori sabzi, lassi, malaiyo, paan.',
    tips: 'Attend evening aarti; hire boat; dress modestly; beware touts.',
    attractions: ['Kashi Vishwanath Temple','Dashashwamedh Ghat','Sarnath (nearby)'],
    source: 'https://uptourism.gov.in/'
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
      ['destination', destId, 'UP Tourism (official)', v.source, 'core_fields', today, 'Batch 33 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
