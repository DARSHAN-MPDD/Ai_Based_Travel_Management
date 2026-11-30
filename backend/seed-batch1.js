const { pool } = require('./config/database');

const regions = [
 {name:'Andhra Pradesh',slug:'andhra-pradesh',type:'state',capital:'Amaravati',desc:'Coastal state with temples, beaches and Eastern Ghats.',cover:'/images/7.1.jpg'},
 {name:'Arunachal Pradesh',slug:'arunachal-pradesh',type:'state',capital:'Itanagar',desc:'Himalayan state, land of dawn-lit mountains.',cover:'/images/8.1.jpg'},
 {name:'Assam',slug:'assam',type:'state',capital:'Dispur',desc:'Tea gardens, Brahmaputra and wildlife.',cover:'/images/9.1.jpg'},
 {name:'Bihar',slug:'bihar',type:'state',capital:'Patna',desc:'Ancient land of Nalanda and Bodh Gaya.',cover:'/images/10.1.jpg'},
 {name:'Chhattisgarh',slug:'chhattisgarh',type:'state',capital:'Raipur',desc:'Forests, waterfalls and tribal culture.',cover:'/images/11.1.jpg'},
];

const dests = {
 'andhra-pradesh': [
  {name:'Visakhapatnam',slug:'visakhapatnam',district:'Visakhapatnam',category:'Beach',lat:17.6868,lng:83.2185,cover:'/images/7.1.jpg',short:'Coastal port city.',detail:'Visakhapatnam is a coastal city on Bay of Bengal.',best:'October to March',how:'Road, rail and air.',culture:'Coastal Andhra.',food:'Seafood.',tips:'Visit Araku Valley nearby.'},
  {name:'Araku Valley',slug:'araku-valley',district:'Alluri Sitharama Raju',category:'Hill Station',lat:18.3274,lng:82.8716,cover:'/images/7.2.jpg',short:'Scenic hill station.',detail:'Araku Valley is a hill station in Eastern Ghats.',best:'September to February',how:'Road and rail from Vizag.',culture:'Tribal culture.',food:'Bamboo chicken.',tips:'Take Vistadome train.'},
  {name:'Tirupati',slug:'tirupati',district:'Chittoor',category:'Pilgrimage',lat:13.6288,lng:79.4192,cover:'/images/7.3.jpg',short:'Temple city.',detail:'Tirupati is famous for Sri Venkateswara Temple.',best:'September to March',how:'Road, rail and air.',culture:'Pilgrimage traditions.',food:'Tirupati laddu.',tips:'Book darshan online.'},
  {name:'Vijayawada',slug:'vijayawada',district:'Krishna',category:'City',lat:16.5062,lng:80.6480,cover:'/images/7.4.jpg',short:'City on Krishna river.',detail:'Vijayawada is a major commercial city.',best:'November to February',how:'Road, rail and air.',culture:'Andhra culture.',food:'Pulihora.',tips:'See Kanaka Durga temple.'},
  {name:'Gandikota',slug:'gandikota',district:'Kadapa',category:'Heritage',lat:14.8134,lng:78.2857,cover:'/images/8.1.jpg',short:'Grand Canyon of India.',detail:'Gandikota gorge on Penna river.',best:'October to March',how:'Road from Kadapa.',culture:'Heritage.',food:'Local Andhra.',tips:'Carry water.'},
 ],
 'arunachal-pradesh': [
  {name:'Tawang',slug:'tawang',district:'Tawang',category:'Heritage',lat:27.5861,lng:91.8594,cover:'/images/8.2.jpg',short:'High-altitude town.',detail:'Tawang is home to Tawang Monastery.',best:'March to June, September to October',how:'Road from Guwahati/Tezpur.',culture:'Monpa Buddhist.',food:'Thukpa.',tips:'Carry warm clothes.'},
  {name:'Ziro Valley',slug:'ziro-valley',district:'Lower Subansiri',category:'Valley',lat:27.5916,lng:93.8319,cover:'/images/8.3.jpg',short:'Scenic valley.',detail:'Ziro Valley has rice fields and Apatani culture.',best:'March to April, October to November',how:'Road from Itanagar.',culture:'Apatani.',food:'Local cuisine.',tips:'Attend Ziro Music Festival.'},
  {name:'Bomdila',slug:'bomdila',district:'West Kameng',category:'Hill Station',lat:27.2643,lng:92.4196,cover:'/images/8.4.jpg',short:'Hill town.',detail:'Bomdila offers Himalayan views.',best:'April to October',how:'Road from Tezpur.',culture:'Monpa.',food:'Local.',tips:'Visit monastery.'},
  {name:'Itanagar',slug:'itanagar',district:'Papum Pare',category:'City',lat:27.0844,lng:93.6053,cover:'/images/9.1.jpg',short:'State capital.',detail:'Itanagar has Ita Fort and Ganga Lake.',best:'October to April',how:'Road and air (Hollongi airport).',culture:'Tribal mix.',food:'Local.',tips:'Visit museum.'},
  {name:'Namdapha National Park',slug:'namdapha-national-park',district:'Changlang',category:'Wildlife',lat:27.49,lng:96.01,cover:'/images/9.2.jpg',short:'Biodiversity hotspot.',detail:'Namdapha is a national park in Eastern Himalayas.',best:'October to April',how:'Road from Miao.',culture:'Forest.',food:'Local.',tips:'Permits required.'},
 ],
 'assam': [
  {name:'Kaziranga National Park',slug:'kaziranga-national-park',district:'Golaghat/Nagaon',category:'Wildlife',lat:26.5775,lng:93.1711,cover:'/images/9.3.jpg',short:'One-horned rhino habitat.',detail:'Kaziranga is a UNESCO World Heritage Site.',best:'November to April',how:'Road from Guwahati.',culture:'Assamese.',food:'Assamese thali.',tips:'Book safari in advance.'},
  {name:'Majuli',slug:'majuli',district:'Majuli',category:'Island',lat:27.0010,lng:94.2167,cover:'/images/9.4.jpg',short:'River island.',detail:'Majuli is the world largest river island.',best:'October to March',how:'Ferry from Jorhat.',culture:'Vaishnavite.',food:'Local.',tips:'Stay in satra.'},
  {name:'Guwahati',slug:'guwahati',district:'Kamrup Metropolitan',category:'City',lat:26.1445,lng:91.7362,cover:'/images/10.1.jpg',short:'Gateway to Northeast.',detail:'Guwahati has Kamakhya Temple.',best:'October to April',how:'Road, rail and air.',culture:'Assamese.',food:'Khaar.',tips:'Visit Umananda island.'},
  {name:'Sivasagar',slug:'sivasagar',district:'Sivasagar',category:'Heritage',lat:26.9833,lng:94.6333,cover:'/images/10.2.jpg',short:'Ahom capital.',detail:'Sivasagar has Ahom monuments.',best:'October to March',how:'Road and rail.',culture:'Ahom.',food:'Local.',tips:'See Shiva dol.'},
  {name:'Haflong',slug:'haflong',district:'Dima Hasao',category:'Hill Station',lat:25.1667,lng:93.0167,cover:'/images/10.3.jpg',short:'Only hill station.',detail:'Haflong is a hill station in Assam.',best:'September to May',how:'Road and rail.',culture:'Tribal.',food:'Local.',tips:'Visit Jatinga.'},
 ],
 'bihar': [
  {name:'Bodh Gaya',slug:'bodh-gaya',district:'Gaya',category:'Pilgrimage',lat:24.6951,lng:84.9914,cover:'/images/10.4.jpg',short:'Buddha enlightenment site.',detail:'Bodh Gaya is where Buddha attained enlightenment.',best:'October to March',how:'Road, rail and air.',culture:'Buddhist.',food:'Local.',tips:'Visit Mahabodhi Temple.'},
  {name:'Nalanda',slug:'nalanda',district:'Nalanda',category:'Heritage',lat:25.1357,lng:85.4434,cover:'/images/11.1.jpg',short:'Ancient university.',detail:'Nalanda ruins of ancient university.',best:'October to March',how:'Road and rail.',culture:'Heritage.',food:'Local.',tips:'Hire guide.'},
  {name:'Rajgir',slug:'rajgir',district:'Nalanda',category:'Heritage',lat:25.0280,lng:85.4210,cover:'/images/11.2.jpg',short:'Ancient city.',detail:'Rajgir was Magadha capital.',best:'October to March',how:'Road.',culture:'Historic.',food:'Local.',tips:'Take ropeway.'},
  {name:'Patna',slug:'patna',district:'Patna',category:'City',lat:25.5941,lng:85.1376,cover:'/images/11.3.jpg',short:'State capital.',detail:'Patna is an ancient city on Ganga.',best:'October to March',how:'Road, rail and air.',culture:'Bihari.',food:'Litti chokha.',tips:'Visit Golghar.'},
  {name:'Vaishali',slug:'vaishali',district:'Vaishali',category:'Pilgrimage',lat:25.9935,lng:85.1334,cover:'/images/11.4.jpg',short:'Birthplace of Mahavira.',detail:'Vaishali is Jain and Buddhist site.',best:'October to March',how:'Road.',culture:'Religious.',food:'Local.',tips:'See Ashokan pillar.'},
 ],
 'chhattisgarh': [
  {name:'Raipur',slug:'raipur',district:'Raipur',category:'City',lat:21.2514,lng:81.6296,cover:'/images/12.1.jpg',short:'State capital.',detail:'Raipur is capital of Chhattisgarh.',best:'October to March',how:'Road, rail and air.',culture:'Chhattisgarhi.',food:'Chila.',tips:'Visit Nandan Van.'},
  {name:'Jagdalpur',slug:'jagdalpur',district:'Bastar',category:'City',lat:19.0744,lng:82.0298,cover:'/images/12.2.jpg',short:'Bastar headquarters.',detail:'Jagdalpur is gateway to Bastar.',best:'October to February',how:'Road.',culture:'Tribal.',food:'Local.',tips:'Visit Chitrakote.'},
  {name:'Chitrakote Waterfall',slug:'chitrakote-waterfall',district:'Bastar',category:'Nature',lat:19.2055,lng:81.7000,cover:'/images/12.3.jpg',short:'Widest waterfall.',detail:'Chitrakote is India widest waterfall.',best:'July to October',how:'Road from Jagdalpur.',culture:'Nature.',food:'Local.',tips:'Visit during monsoon.'},
  {name:'Mainpat',slug:'mainpat',district:'Surguja',category:'Hill Station',lat:22.837,lng:83.315,cover:'/images/12.4.jpg',short:'Shimla of Chhattisgarh.',detail:'Mainpat is a hill station.',best:'November to February',how:'Road.',culture:'Tibetan.',food:'Local.',tips:'Cool climate.'},
  {name:'Kanger Valley National Park',slug:'kanger-valley-national-park',district:'Bastar',category:'Wildlife',lat:18.832,lng:82.011,cover:'/images/1.1.jpg',short:'National park.',detail:'Kanger Valley has caves and waterfalls.',best:'November to June',how:'Road from Jagdalpur.',culture:'Forest.',food:'Local.',tips:'Visit Kutumsar caves.'},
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
  console.log('Batch1 seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
