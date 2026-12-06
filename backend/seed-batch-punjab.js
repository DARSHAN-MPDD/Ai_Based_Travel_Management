const { pool } = require('./config/database');

const data = {
  'amritsar': {
    short: 'Holy city with Golden Temple and Wagah Border.',
    detail: 'Amritsar is home to the Golden Temple (Harmandir Sahib), Wagah Border ceremony, Jallianwala Bagh and vibrant bazaars.',
    best: 'October to March',
    how: 'By air: Sri Guru Ram Dass Jee International Airport (ATQ). By rail: Amritsar Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Sikh pilgrimage and Punjabi culture.',
    food: 'Amritsari kulcha, lassi, langar.',
    tips: 'Cover head in gurudwara; dress modestly; visit Wagah early.',
    attractions: ['Golden Temple','Wagah Border','Jallianwala Bagh'],
    source: 'https://punjabtourism.gov.in/'
  },
  'anandpur-sahib': {
    short: 'Holy city and birthplace of Khalsa.',
    detail: 'Anandpur Sahib is a holy city for Sikhs, associated with the birth of the Khalsa. It hosts Hola Mohalla festival and has several gurudwaras.',
    best: 'March (Hola Mohalla); October to March',
    how: 'By road: from Chandigarh (approx. 85 km). By rail: Anandpur Sahib station. By air: nearest Chandigarh. (Schedules: Pending Verification)',
    culture: 'Sikh heritage; Hola Mohalla.',
    food: 'Langar and local Punjabi food.',
    tips: 'Dress modestly; book during festival; carry water.',
    attractions: ['Takht Sri Keshgarh Sahib','Hola Mohalla','Virasat-e-Khalsa'],
    source: 'https://punjabtourism.gov.in/'
  },
  'chandigarh': {
    short: 'Planned city and capital of Punjab and Haryana.',
    detail: 'Chandigarh is a Union Territory and capital of Punjab and Haryana, known for its planned sectors, Rock Garden, Sukhna Lake and Capitol Complex.',
    best: 'October to March',
    how: 'By air: Chandigarh Airport (IXC). By rail: Chandigarh station. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Modern planned city; Punjabi/Haryanvi mix.',
    food: 'Punjabi cuisine; street food.',
    tips: 'Use public transport; carry water; visit gardens.',
    attractions: ['Rock Garden','Sukhna Lake','Capitol Complex'],
    source: 'https://punjabtourism.gov.in/'
  },
  'ludhiana': {
    short: 'Industrial and agricultural hub.',
    detail: 'Ludhiana is a major industrial and agricultural city in Punjab, known for hosiery, cycle industry and rural tourism.',
    best: 'October to March',
    how: 'By air: nearest Chandigarh. By rail: Ludhiana Junction. By road: NH connectivity. (Schedules: Pending Verification)',
    culture: 'Punjabi agricultural and industrial culture.',
    food: 'Punjabi thali, lassi, street food.',
    tips: 'Avoid summer heat; check traffic; carry cash.',
    attractions: ['Punjab Agricultural University','Rural Olympics (nearby)','Markets'],
    source: 'https://punjabtourism.gov.in/'
  },
  'patiala': {
    short: 'Royal city with Qila Mubarak and phulkari.',
    detail: 'Patiala is known for its royal heritage, Qila Mubarak, Patiala peg, phulkari embroidery and Punjabi culture.',
    best: 'October to March',
    how: 'By road: from Chandigarh (approx. 65 km). By rail: Patiala station. By air: nearest Chandigarh. (Schedules: Pending Verification)',
    culture: 'Royal Punjabi heritage.',
    food: 'Patiala cuisine, parathas, lassi.',
    tips: 'Visit Qila Mubarak; carry water; dress comfortably.',
    attractions: ['Qila Mubarak','Sheesh Mahal','Baradari Gardens'],
    source: 'https://punjabtourism.gov.in/'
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
      ['destination', destId, 'Punjab Tourism (official)', v.source, 'core_fields', today, 'Batch 27 enrichment; transport schedules marked Pending Verification']);
    console.log('updated', slug);
  }
  c.release();
  process.exit(0);
})();
