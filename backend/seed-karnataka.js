const { pool } = require('./config/database');

const state = {
  name: 'Karnataka', slug: 'karnataka', type: 'state', capital: 'Bengaluru',
  description: 'Karnataka is a state in southern India known for its diverse landscapes, rich heritage, historic monuments, hill stations and beaches.',
  cover_image: '/images/1.1.jpg'
};

const dests = [
  { name:'Bengaluru', slug:'bengaluru', district:'Bengaluru Urban', category:'City',
    short_description:'The Silicon Valley of India, blending modern tech hubs with gardens and palaces.',
    detailed_description:'Bengaluru (Bangalore) is the capital of Karnataka and a major IT hub. It is known for pleasant climate, parks, palaces, and vibrant culture.',
    lat:12.9716, lng:77.5946, cover:'/images/2.1.jpg',
    best:'October to February', how:'By road, rail and air (Kempegowda International Airport).',
    culture:'Cosmopolitan with Kannada traditions.', food:'Bisi bele bath, dosa, filter coffee.', tips:'Traffic can be heavy; use metro.' },
  { name:'Mysuru', slug:'mysuru', district:'Mysuru', category:'Heritage',
    short_description:'The City of Palaces, famous for Mysore Palace and Dasara festival.',
    detailed_description:'Mysuru is renowned for its royal heritage, palaces, and the grand Dasara celebration.',
    lat:12.2958, lng:76.6394, cover:'/images/3.1.jpg',
    best:'October to March', how:'By road and rail; nearest airport Mysuru/Bengaluru.',
    culture:'Royal Mysore traditions.', food:'Mysore pak, masala dosa.', tips:'Visit palace at night during Dasara.' },
  { name:'Coorg (Kodagu)', slug:'coorg', district:'Kodagu', category:'Hill Station',
    short_description:'Scotland of India, with coffee plantations, hills and waterfalls.',
    detailed_description:'Coorg (Kodagu) is a scenic hill district known for coffee estates, misty hills and waterfalls.',
    lat:12.4244, lng:75.7382, cover:'/images/4.1.jpg',
    best:'October to March', how:'By road from Bengaluru/Mysuru; nearest airports Mangaluru/Bengaluru.',
    culture:'Kodava culture and traditions.', food:'Pandi curry, akki roti.', tips:'Carry warm clothes.' },
  { name:'Hampi', slug:'hampi', district:'Vijayanagara', category:'Heritage',
    short_description:'UNESCO World Heritage ruins of the Vijayanagara Empire.',
    detailed_description:'Hampi is a UNESCO World Heritage Site with ancient temples and boulder landscapes.',
    lat:15.3350, lng:76.4600, cover:'/images/5.1.jpg',
    best:'October to February', how:'By road/rail to Hospet; nearest airport Hubli/Bengaluru.',
    culture:'Ancient Vijayanagara heritage.', food:'South Indian vegetarian fare.', tips:'Wear comfortable shoes; hot climate.' },
  { name:'Gokarna', slug:'gokarna', district:'Uttara Kannada', category:'Beach',
    short_description:'A serene coastal town with pristine beaches and temples.',
    detailed_description:'Gokarna is a small temple town with beautiful beaches and relaxed vibe.',
    lat:14.5436, lng:74.3184, cover:'/images/6.1.jpg',
    best:'October to March', how:'By road/rail; nearest airport Goa (Dabolim).',
    culture:'Temple town traditions.', food:'Seafood, coastal Karnataka cuisine.', tips:'Respect temple dress codes.' },
];

async function run() {
  // state
  const [s] = await pool.execute('SELECT id FROM states WHERE slug=?', [state.slug]);
  let stateId;
  if (s.length) stateId = s[0].id;
  else {
    const [r] = await pool.execute('INSERT INTO states (name,slug,type,capital,description,cover_image) VALUES (?,?,?,?,?,?)',
      [state.name,state.slug,state.type,state.capital,state.description,state.cover_image]);
    stateId = r.insertId;
  }
  for (const d of dests) {
    const [e] = await pool.execute('SELECT id FROM destinations WHERE slug=?', [d.slug]);
    if (e.length) continue;
    await pool.execute(`INSERT INTO destinations (state_id,name,slug,district,category,short_description,detailed_description,latitude,longitude,cover_image,best_time,how_to_reach,local_culture,famous_food,travel_tips,is_active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,TRUE)`,
      [stateId,d.name,d.slug,d.district,d.category,d.short_description,d.detailed_description,d.lat,d.lng,d.cover,d.best,d.how,d.culture,d.food,d.tips]);
  }
  console.log('Seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
