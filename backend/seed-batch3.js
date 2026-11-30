const { pool } = require('./config/database');

const regions = [
 {name:'Kerala',slug:'kerala',type:'state',capital:'Thiruvananthapuram',desc:'Backwaters, beaches and spices.',cover:'/images/8.2.jpg'},
 {name:'Madhya Pradesh',slug:'madhya-pradesh',type:'state',capital:'Bhopal',desc:'Heart of India with forts and wildlife.',cover:'/images/9.2.jpg'},
 {name:'Maharashtra',slug:'maharashtra',type:'state',capital:'Mumbai',desc:'Financial capital and diverse landscapes.',cover:'/images/10.2.jpg'},
 {name:'Manipur',slug:'manipur',type:'state',capital:'Imphal',desc:'Jewel of India with lakes and valleys.',cover:'/images/11.2.jpg'},
 {name:'Meghalaya',slug:'meghalaya',type:'state',capital:'Shillong',desc:'Abode of clouds with living root bridges.',cover:'/images/12.2.jpg'},
];

const dests = {
 'kerala': [
  {name:'Munnar',slug:'munnar',district:'Idukki',category:'Hill Station',lat:10.0889,lng:77.0595,cover:'/images/1.3.jpg',short:'Tea hills.',detail:'Munnar is a hill station.',best:'September to March',how:'Road.',culture:'Keralite.',food:'Appam.',tips:'Visit tea museum.'},
  {name:'Alleppey',slug:'alleppey',district:'Alappuzha',category:'Backwater',lat:9.4981,lng:76.3388,cover:'/images/2.3.jpg',short:'Backwaters.',detail:'Alleppey backwaters.',best:'November to February',how:'Road and rail.',culture:'Keralite.',food:'Karimeen.',tips:'Houseboat.'},
  {name:'Kochi',slug:'kochi',district:'Ernakulam',category:'City',lat:9.9312,lng:76.2673,cover:'/images/3.3.jpg',short:'Port city.',detail:'Kochi has Chinese nets.',best:'October to March',how:'Road, rail, air.',culture:'Cosmopolitan.',food:'Seafood.',tips:'Fort Kochi.'},
  {name:'Wayanad',slug:'wayanad',district:'Wayanad',category:'Nature',lat:11.6854,lng:76.1320,cover:'/images/4.3.jpg',short:'Forests.',detail:'Wayanad wildlife and hills.',best:'October to May',how:'Road.',culture:'Tribal.',food:'Local.',tips:'Safari.'},
  {name:'Varkala',slug:'varkala',district:'Thiruvananthapuram',category:'Beach',lat:8.7379,lng:76.7163,cover:'/images/5.3.jpg',short:'Cliff beach.',detail:'Varkala beach cliffs.',best:'October to March',how:'Road and rail.',culture:'Coastal.',food:'Seafood.',tips:'Sunset.'},
 ],
 'madhya-pradesh': [
  {name:'Khajuraho',slug:'khajuraho',district:'Chhatarpur',category:'Heritage',lat:24.8318,lng:79.9199,cover:'/images/6.3.jpg',short:'Temples.',detail:'Khajuraho temples.',best:'October to March',how:'Road and air.',culture:'Heritage.',food:'Local.',tips:'Sound show.'},
  {name:'Bandhavgarh',slug:'bandhavgarh',district:'Umaria',category:'Wildlife',lat:23.709,lng:81.036,cover:'/images/7.3.jpg',short:'Tiger reserve.',detail:'Bandhavgarh National Park.',best:'October to June',how:'Road.',culture:'Forest.',food:'Local.',tips:'Safari.'},
  {name:'Ujjain',slug:'ujjain',district:'Ujjain',category:'Pilgrimage',lat:23.1765,lng:75.7885,cover:'/images/8.3.jpg',short:'Mahakaleshwar.',detail:'Ujjain is sacred city.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Local.',tips:'Bhasma aarti.'},
  {name:'Orchha',slug:'orchha',district:'Niwari',category:'Heritage',lat:25.3519,lng:78.6398,cover:'/images/9.3.jpg',short:'Palaces.',detail:'Orchha has palaces.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'River rafting.'},
  {name:'Pachmarhi',slug:'pachmarhi',district:'Hoshangabad',category:'Hill Station',lat:22.467,lng:78.433,cover:'/images/10.3.jpg',short:'Hill station.',detail:'Pachmarhi is a hill station.',best:'October to June',how:'Road.',culture:'Nature.',food:'Local.',tips:'Trekking.'},
 ],
 'maharashtra': [
  {name:'Mumbai',slug:'mumbai',district:'Mumbai',category:'City',lat:19.0760,lng:72.8777,cover:'/images/11.3.jpg',short:'Financial capital.',detail:'Mumbai is financial capital.',best:'November to February',how:'Road, rail, air.',culture:'Cosmopolitan.',food:'Vada pav.',tips:'Local trains.'},
  {name:'Pune',slug:'pune',district:'Pune',category:'City',lat:18.5204,lng:73.8567,cover:'/images/12.3.jpg',short:'Cultural city.',detail:'Pune has forts.',best:'October to February',how:'Road and air.',culture:'Marathi.',food:'Misal.',tips:'Visit Shaniwar Wada.'},
  {name:'Lonavala',slug:'lonavala',district:'Pune',category:'Hill Station',lat:18.7537,lng:73.4068,cover:'/images/1.4.jpg',short:'Hill station.',detail:'Lonavala is hill station.',best:'June to September',how:'Road and rail.',culture:'Nature.',food:'Chikki.',tips:'Monsoon.'},
  {name:'Ajanta Ellora',slug:'ajanta-ellora',district:'Aurangabad',category:'Heritage',lat:20.5519,lng:75.6984,cover:'/images/2.4.jpg',short:'Cave temples.',detail:'Ajanta Ellora caves.',best:'October to March',how:'Road and air.',culture:'Heritage.',food:'Local.',tips:'Guide.'},
  {name:'Mahabaleshwar',slug:'mahabaleshwar',district:'Satara',category:'Hill Station',lat:17.9237,lng:73.6586,cover:'/images/3.4.jpg',short:'Hill station.',detail:'Mahabaleshwar strawberries.',best:'October to June',how:'Road.',culture:'Nature.',food:'Strawberries.',tips:'Boating.'},
 ],
 'manipur': [
  {name:'Imphal',slug:'imphal',district:'Imphal West',category:'City',lat:24.8170,lng:93.9368,cover:'/images/4.4.jpg',short:'State capital.',detail:'Imphal is capital.',best:'October to March',how:'Road and air.',culture:'Manipuri.',food:'Eromba.',tips:'Visit Kangla.'},
  {name:'Loktak Lake',slug:'loktak-lake',district:'Bishnupur',category:'Nature',lat:24.45,lng:93.78,cover:'/images/5.4.jpg',short:'Floating lake.',detail:'Loktak Lake phumdis.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Boat ride.'},
  {name:'Kangla Fort',slug:'kangla-fort',district:'Imphal West',category:'Heritage',lat:24.81,lng:93.94,cover:'/images/6.4.jpg',short:'Fort.',detail:'Kangla Fort heritage.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Museum.'},
  {name:'Ukhrul',slug:'ukhrul',district:'Ukhrul',category:'Hill Station',lat:25.11,lng:94.36,cover:'/images/7.4.jpg',short:'Hill town.',detail:'Ukhrul scenic.',best:'October to April',how:'Road.',culture:'Tangkhul.',food:'Local.',tips:'Trekking.'},
  {name:'Keibul Lamjao',slug:'keibul-lamjao',district:'Bishnupur',category:'Wildlife',lat:24.47,lng:93.82,cover:'/images/8.4.jpg',short:'National park.',detail:'Keibul Lamjao national park.',best:'November to March',how:'Road.',culture:'Wildlife.',food:'Local.',tips:'Sangai deer.'},
 ],
 'meghalaya': [
  {name:'Shillong',slug:'shillong',district:'East Khasi Hills',category:'City',lat:25.5788,lng:91.8933,cover:'/images/9.4.jpg',short:'Scotland of East.',detail:'Shillong is capital.',best:'September to May',how:'Road and air.',culture:'Khasi.',food:'Jadoh.',tips:'Ward Lake.'},
  {name:'Cherrapunji',slug:'cherrapunji',district:'East Khasi Hills',category:'Nature',lat:25.296,lng:91.736,cover:'/images/10.4.jpg',short:'Wettest place.',detail:'Cherrapunji waterfalls.',best:'October to May',how:'Road.',culture:'Khasi.',food:'Local.',tips:'Living root bridge.'},
  {name:'Mawlynnong',slug:'mawlynnong',district:'East Khasi Hills',category:'Village',lat:25.205,lng:91.912,cover:'/images/11.4.jpg',short:'Cleanest village.',detail:'Mawlynnong village.',best:'October to April',how:'Road.',culture:'Khasi.',food:'Local.',tips:'Root bridge.'},
  {name:'Dawki',slug:'dawki',district:'West Jaintia Hills',category:'Nature',lat:25.18,lng:92.02,cover:'/images/12.4.jpg',short:'Crystal river.',detail:'Dawki river.',best:'October to April',how:'Road.',culture:'Khasi.',food:'Local.',tips:'Boating.'},
  {name:'Nongriat',slug:'nongriat',district:'East Khasi Hills',category:'Nature',lat:25.25,lng:91.68,cover:'/images/1.1.jpg',short:'Double decker bridge.',detail:'Nongriat root bridges.',best:'October to April',how:'Trek.',culture:'Khasi.',food:'Local.',tips:'Trekking.'},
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
  console.log('Batch3 seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
