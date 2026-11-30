const { pool } = require('./config/database');

const regions = [
 {name:'Goa',slug:'goa',type:'state',capital:'Panaji',desc:'Beaches, churches and vibrant culture.',cover:'/images/1.2.jpg'},
 {name:'Gujarat',slug:'gujarat',type:'state',capital:'Gandhinagar',desc:'Land of lions, white desert and heritage.',cover:'/images/2.2.jpg'},
 {name:'Haryana',slug:'haryana',type:'state',capital:'Chandigarh',desc:'Agrarian state with historic sites.',cover:'/images/3.2.jpg'},
 {name:'Himachal Pradesh',slug:'himachal-pradesh',type:'state',capital:'Shimla',desc:'Himalayan hill stations and valleys.',cover:'/images/4.2.jpg'},
 {name:'Jharkhand',slug:'jharkhand',type:'state',capital:'Ranchi',desc:'Forests, waterfalls and mineral wealth.',cover:'/images/5.2.jpg'},
];

const dests = {
 'goa': [
  {name:'Baga Beach',slug:'baga-beach',district:'North Goa',category:'Beach',lat:15.555,lng:73.751,cover:'/images/1.2.jpg',short:'Popular beach.',detail:'Baga Beach is a popular beach in North Goa.',best:'November to February',how:'Road from Panaji.',culture:'Goan.',food:'Seafood.',tips:'Crowded in season.'},
  {name:'Calangute Beach',slug:'calangute-beach',district:'North Goa',category:'Beach',lat:15.543,lng:73.755,cover:'/images/1.3.jpg',short:'Queen of beaches.',detail:'Calangute is largest beach in North Goa.',best:'November to February',how:'Road.',culture:'Goan.',food:'Seafood.',tips:'Water sports available.'},
  {name:'Panaji',slug:'panaji',district:'North Goa',category:'City',lat:15.4909,lng:73.8278,cover:'/images/1.4.jpg',short:'State capital.',detail:'Panaji is capital of Goa.',best:'November to February',how:'Road, rail and air.',culture:'Portuguese heritage.',food:'Vindaloo.',tips:'Visit Fontainhas.'},
  {name:'Old Goa',slug:'old-goa',district:'North Goa',category:'Heritage',lat:15.503,lng:73.911,cover:'/images/2.1.jpg',short:'Churches heritage.',detail:'Old Goa has UNESCO churches.',best:'November to February',how:'Road from Panaji.',culture:'Portuguese.',food:'Local.',tips:'Visit Basilica.'},
  {name:'Dudhsagar Falls',slug:'dudhsagar-falls',district:'South Goa',category:'Nature',lat:15.314,lng:74.314,cover:'/images/2.2.jpg',short:'Four-tiered waterfall.',detail:'Dudhsagar Falls on Mandovi river.',best:'June to September',how:'Road and rail.',culture:'Nature.',food:'Local.',tips:'Jeep safari.'},
 ],
 'gujarat': [
  {name:'Ahmedabad',slug:'ahmedabad',district:'Ahmedabad',category:'City',lat:23.0225,lng:72.5714,cover:'/images/2.3.jpg',short:'Heritage city.',detail:'Ahmedabad is a UNESCO heritage city.',best:'October to March',how:'Road, rail and air.',culture:'Gujarati.',food:'Dhokla.',tips:'Visit Sabarmati Ashram.'},
  {name:'Gir National Park',slug:'gir-national-park',district:'Junagadh',category:'Wildlife',lat:21.124,lng:70.793,cover:'/images/2.4.jpg',short:'Asiatic lions.',detail:'Gir is home to Asiatic lions.',best:'December to March',how:'Road.',culture:'Wildlife.',food:'Local.',tips:'Book safari.'},
  {name:'Rann of Kutch',slug:'rann-of-kutch',district:'Kutch',category:'Desert',lat:23.733,lng:69.666,cover:'/images/3.1.jpg',short:'White salt desert.',detail:'Great Rann of Kutch white desert.',best:'November to February',how:'Road.',culture:'Kutchi.',food:'Local.',tips:'Visit during Rann Utsav.'},
  {name:'Dwarka',slug:'dwarka',district:'Devbhumi Dwarka',category:'Pilgrimage',lat:22.244,lng:68.968,cover:'/images/3.2.jpg',short:'Krishna city.',detail:'Dwarka is a sacred city.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Local.',tips:'Visit Dwarkadhish temple.'},
  {name:'Somnath',slug:'somnath',district:'Gir Somnath',category:'Pilgrimage',lat:20.888,lng:70.401,cover:'/images/3.3.jpg',short:'Jyotirlinga temple.',detail:'Somnath Temple is a Jyotirlinga.',best:'October to March',how:'Road.',culture:'Pilgrimage.',food:'Local.',tips:'Attend aarti.'},
 ],
 'haryana': [
  {name:'Kurukshetra',slug:'kurukshetra',district:'Kurukshetra',category:'Pilgrimage',lat:29.969,lng:76.878,cover:'/images/3.4.jpg',short:'Mahabharata land.',detail:'Kurukshetra is land of Mahabharata.',best:'October to March',how:'Road and rail.',culture:'Haryanvi.',food:'Bajra khichdi.',tips:'Visit Brahma Sarovar.'},
  {name:'Sultanpur National Park',slug:'sultanpur-national-park',district:'Gurugram',category:'Wildlife',lat:28.466,lng:76.883,cover:'/images/4.1.jpg',short:'Bird sanctuary.',detail:'Sultanpur is a bird sanctuary.',best:'November to February',how:'Road from Delhi.',culture:'Nature.',food:'Local.',tips:'Carry binoculars.'},
  {name:'Pinjore Gardens',slug:'pinjore-gardens',district:'Panchkula',category:'Garden',lat:30.796,lng:76.915,cover:'/images/4.2.jpg',short:'Mughal garden.',detail:'Pinjore Gardens are Mughal gardens.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Visit Yadavindra Gardens.'},
  {name:'Morni Hills',slug:'morni-hills',district:'Panchkula',category:'Hill Station',lat:30.71,lng:77.09,cover:'/images/4.3.jpg',short:'Hill station.',detail:'Morni Hills is a hill station.',best:'September to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Trekking.'},
  {name:'Surajkund',slug:'surajkund',district:'Faridabad',category:'Heritage',lat:28.5,lng:77.3,cover:'/images/4.4.jpg',short:'Ancient reservoir.',detail:'Surajkund is an ancient reservoir.',best:'February (crafts mela)',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Visit during mela.'},
 ],
 'himachal-pradesh': [
  {name:'Shimla',slug:'shimla',district:'Shimla',category:'Hill Station',lat:31.1048,lng:77.1734,cover:'/images/5.1.jpg',short:'State capital hill station.',detail:'Shimla is capital of Himachal.',best:'March to June, December to January',how:'Road and rail.',culture:'Colonial.',food:'Siddu.',tips:'Walk Mall Road.'},
  {name:'Manali',slug:'manali',district:'Kullu',category:'Hill Station',lat:32.2396,lng:77.1887,cover:'/images/5.2.jpg',short:'Mountain resort.',detail:'Manali is a popular hill station.',best:'March to June, December to February',how:'Road.',culture:'Himachali.',food:'Trout.',tips:'Visit Solang Valley.'},
  {name:'Dharamshala',slug:'dharamshala',district:'Kangra',category:'Hill Station',lat:32.219,lng:76.323,cover:'/images/5.3.jpg',short:'Dalai Lama residence.',detail:'Dharamshala is home to Dalai Lama.',best:'March to June, September to November',how:'Road and air.',culture:'Tibetan.',food:'Momos.',tips:'Visit McLeod Ganj.'},
  {name:'Dalhousie',slug:'dalhousie',district:'Chamba',category:'Hill Station',lat:32.538,lng:75.971,cover:'/images/5.4.jpg',short:'Colonial hill station.',detail:'Dalhousie offers scenic views.',best:'March to June, September to November',how:'Road.',culture:'Colonial.',food:'Local.',tips:'Visit Khajjiar.'},
  {name:'Kullu',slug:'kullu',district:'Kullu',category:'Valley',lat:31.957,lng:77.109,cover:'/images/6.1.jpg',short:'Valley of gods.',detail:'Kullu Valley is scenic.',best:'March to June, September to November',how:'Road.',culture:'Himachali.',food:'Local.',tips:'Dussehra festival.'},
 ],
 'jharkhand': [
  {name:'Ranchi',slug:'ranchi',district:'Ranchi',category:'City',lat:23.3441,lng:85.3096,cover:'/images/6.2.jpg',short:'State capital.',detail:'Ranchi is capital of Jharkhand.',best:'October to March',how:'Road, rail and air.',culture:'Tribal.',food:'Litti.',tips:'Visit waterfalls.'},
  {name:'Deoghar',slug:'deoghar',district:'Deoghar',category:'Pilgrimage',lat:24.483,lng:86.696,cover:'/images/6.3.jpg',short:'Baba Baidyanath.',detail:'Deoghar has Baidyanath Jyotirlinga.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Local.',tips:'Visit during Shravan.'},
  {name:'Netarhat',slug:'netarhat',district:'Latehar',category:'Hill Station',lat:23.483,lng:84.267,cover:'/images/6.4.jpg',short:'Queen of Chotanagpur.',detail:'Netarhat is a hill station.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Sunrise point.'},
  {name:'Betla National Park',slug:'betla-national-park',district:'Latehar',category:'Wildlife',lat:23.883,lng:84.183,cover:'/images/7.1.jpg',short:'Wildlife sanctuary.',detail:'Betla is a national park.',best:'November to April',how:'Road.',culture:'Forest.',food:'Local.',tips:'Safari.'},
  {name:'Patratu Valley',slug:'patratu-valley',district:'Ramgarh',category:'Valley',lat:23.65,lng:85.283,cover:'/images/7.2.jpg',short:'Scenic valley.',detail:'Patratu Valley has lake and hills.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Drive valley road.'},
 ],
};

async function run(){
  for(const r of regions){
    const [s]=await pool.execute('SELECT id FROM states WHERE slug=?',[r.slug]);
    let sid;
    if(s.length) sid=s[0].id;
    else {
      const [res]=await pool.execute('INSERT INTO states (name,slug,type,capital,description,cover_image) VALUES (?,?,?,?,?,?)',[r.name,r.slug,r.type,r.capital,r.desc,r.cover]);
      sid=res.insertId;
    }
    for(const d of dests[r.slug]){
      const [e]=await pool.execute('SELECT id FROM destinations WHERE slug=?',[d.slug]);
      if(e.length) continue;
      await pool.execute(`INSERT INTO destinations (state_id,name,slug,district,category,short_description,detailed_description,latitude,longitude,cover_image,best_time,how_to_reach,local_culture,famous_food,travel_tips,is_active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,TRUE)`,
        [sid,d.name,d.slug,d.district,d.category,d.short,d.detail,d.lat,d.lng,d.cover,d.best,d.how,d.culture,d.food,d.tips]);
    }
  }
  console.log('Batch2 seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
