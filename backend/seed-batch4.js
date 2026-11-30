const { pool } = require('./config/database');

const regions = [
 {name:'Mizoram',slug:'mizoram',type:'state',capital:'Aizawl',desc:'Hills, bamboo and vibrant culture.',cover:'/images/1.4.jpg'},
 {name:'Nagaland',slug:'nagaland',type:'state',capital:'Kohima',desc:'Hornbill festival and tribal heritage.',cover:'/images/2.4.jpg'},
 {name:'Odisha',slug:'odisha',type:'state',capital:'Bhubaneswar',desc:'Temples, beaches and wildlife.',cover:'/images/3.4.jpg'},
 {name:'Punjab',slug:'punjab',type:'state',capital:'Chandigarh',desc:'Land of five rivers and Golden Temple.',cover:'/images/4.4.jpg'},
 {name:'Rajasthan',slug:'rajasthan',type:'state',capital:'Jaipur',desc:'Deserts, forts and royal heritage.',cover:'/images/5.4.jpg'},
];

const dests = {
 'mizoram': [
  {name:'Aizawl',slug:'aizawl',district:'Aizawl',category:'City',lat:23.7271,lng:92.7176,cover:'/images/6.1.jpg',short:'State capital.',detail:'Aizawl is capital.',best:'October to March',how:'Road and air.',culture:'Mizo.',food:'Bai.',tips:'Visit markets.'},
  {name:'Champhai',slug:'champhai',district:'Champhai',category:'Town',lat:23.456,lng:93.328,cover:'/images/6.2.jpg',short:'Border town.',detail:'Champhai near Myanmar.',best:'October to March',how:'Road.',culture:'Mizo.',food:'Local.',tips:'Vineyards.'},
  {name:'Lunglei',slug:'lunglei',district:'Lunglei',category:'Town',lat:22.883,lng:92.733,cover:'/images/6.3.jpg',short:'Scenic town.',detail:'Lunglei is scenic.',best:'October to March',how:'Road.',culture:'Mizo.',food:'Local.',tips:'Bridge of rock.'},
  {name:'Serchhip',slug:'serchhip',district:'Serchhip',category:'Town',lat:23.333,lng:92.85,cover:'/images/6.4.jpg',short:'Hill town.',detail:'Serchhip hills.',best:'October to March',how:'Road.',culture:'Mizo.',food:'Local.',tips:'Trekking.'},
  {name:'Reiek',slug:'reiek',district:'Mamit',category:'Hill Station',lat:23.683,lng:92.6,cover:'/images/7.1.jpg',short:'Hill station.',detail:'Reiek peak.',best:'October to March',how:'Road.',culture:'Mizo.',food:'Local.',tips:'Trek.'},
 ],
 'nagaland': [
  {name:'Kohima',slug:'kohima',district:'Kohima',category:'City',lat:25.6751,lng:94.1086,cover:'/images/7.2.jpg',short:'State capital.',detail:'Kohima capital.',best:'October to May',how:'Road and air.',culture:'Naga.',food:'Smoked pork.',tips:'War cemetery.'},
  {name:'Dimapur',slug:'dimapur',district:'Dimapur',category:'City',lat:25.909,lng:93.726,cover:'/images/7.3.jpg',short:'Commercial hub.',detail:'Dimapur gateway.',best:'October to March',how:'Road, rail, air.',culture:'Naga.',food:'Local.',tips:'Kachari ruins.'},
  {name:'Mokokchung',slug:'mokokchung',district:'Mokokchung',category:'Town',lat:26.324,lng:94.513,cover:'/images/7.4.jpg',short:'Cultural town.',detail:'Mokokchung Ao tribe.',best:'October to March',how:'Road.',culture:'Ao.',food:'Local.',tips:'Festivals.'},
  {name:'Mon',slug:'mon',district:'Mon',category:'Town',lat:26.74,lng:95.0,cover:'/images/8.1.jpg',short:'Konyak tribe.',detail:'Mon Konyak.',best:'October to March',how:'Road.',culture:'Konyak.',food:'Local.',tips:'Longwa village.'},
  {name:'Dzukou Valley',slug:'dzukou-valley',district:'Kohima',category:'Valley',lat:25.55,lng:94.05,cover:'/images/8.2.jpg',short:'Valley.',detail:'Dzukou Valley trekking.',best:'June to September',how:'Trek.',culture:'Nature.',food:'Local.',tips:'Camping.'},
 ],
 'odisha': [
  {name:'Bhubaneswar',slug:'bhubaneswar',district:'Khordha',category:'City',lat:20.2961,lng:85.8245,cover:'/images/8.3.jpg',short:'Temple city.',detail:'Bhubaneswar temples.',best:'October to March',how:'Road, rail, air.',culture:'Odia.',food:'Dalma.',tips:'Lingaraj temple.'},
  {name:'Puri',slug:'puri',district:'Puri',category:'Beach',lat:19.8135,lng:85.8312,cover:'/images/8.4.jpg',short:'Jagannath.',detail:'Puri Jagannath temple.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Mahaprasad.',tips:'Rath Yatra.'},
  {name:'Konark',slug:'konark',district:'Puri',category:'Heritage',lat:19.8876,lng:86.108,cover:'/images/9.1.jpg',short:'Sun temple.',detail:'Konark Sun Temple.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'UNESCO.'},
  {name:'Chilika Lake',slug:'chilika-lake',district:'Puri/Ganjam',category:'Nature',lat:19.72,lng:85.32,cover:'/images/9.2.jpg',short:'Lagoon.',detail:'Chilika Lake.',best:'November to February',how:'Road.',culture:'Nature.',food:'Seafood.',tips:'Dolphin watching.'},
  {name:'Cuttack',slug:'cuttack',district:'Cuttack',category:'City',lat:20.4625,lng:85.8828,cover:'/images/9.3.jpg',short:'Silver city.',detail:'Cuttack.',best:'October to March',how:'Road and rail.',culture:'Odia.',food:'Dahibara.',tips:'Barabati fort.'},
 ],
 'punjab': [
  {name:'Amritsar',slug:'amritsar',district:'Amritsar',category:'Pilgrimage',lat:31.634,lng:74.8723,cover:'/images/9.4.jpg',short:'Golden Temple.',detail:'Amritsar Golden Temple.',best:'October to March',how:'Road, rail, air.',culture:'Punjabi.',food:'Amritsari kulcha.',tips:'Wagah border.'},
  {name:'Chandigarh',slug:'chandigarh-city',district:'Chandigarh',category:'City',lat:30.7333,lng:76.7794,cover:'/images/10.1.jpg',short:'Planned city.',detail:'Chandigarh.',best:'October to March',how:'Road, rail, air.',culture:'Punjabi.',food:'Chole bhature.',tips:'Rock Garden.'},
  {name:'Ludhiana',slug:'ludhiana',district:'Ludhiana',category:'City',lat:30.9010,lng:75.8573,cover:'/images/10.2.jpg',short:'Industrial city.',detail:'Ludhiana.',best:'October to March',how:'Road and rail.',culture:'Punjabi.',food:'Makki di roti.',tips:'Punjab Agricultural University.'},
  {name:'Patiala',slug:'patiala',district:'Patiala',category:'Heritage',lat:30.3398,lng:76.3869,cover:'/images/10.3.jpg',short:'Royal city.',detail:'Patiala heritage.',best:'October to March',how:'Road and rail.',culture:'Punjabi.',food:'Patiala peg.',tips:'Qila Mubarak.'},
  {name:'Anandpur Sahib',slug:'anandpur-sahib',district:'Rupnagar',category:'Pilgrimage',lat:31.238,lng:76.501,cover:'/images/10.4.jpg',short:'Sikh pilgrimage.',detail:'Anandpur Sahib.',best:'October to March',how:'Road.',culture:'Sikh.',food:'Langar.',tips:'Hola Mohalla.'},
 ],
 'rajasthan': [
  {name:'Jaipur',slug:'jaipur',district:'Jaipur',category:'City',lat:26.9124,lng:75.7873,cover:'/images/11.1.jpg',short:'Pink City.',detail:'Jaipur forts.',best:'October to March',how:'Road, rail, air.',culture:'Rajasthani.',food:'Dal baati.',tips:'Amber Fort.'},
  {name:'Udaipur',slug:'udaipur',district:'Udaipur',category:'City',lat:24.5854,lng:73.7125,cover:'/images/11.2.jpg',short:'City of lakes.',detail:'Udaipur lakes.',best:'October to March',how:'Road and air.',culture:'Rajasthani.',food:'Laal maas.',tips:'Boat ride.'},
  {name:'Jaisalmer',slug:'jaisalmer',district:'Jaisalmer',category:'Desert',lat:26.9157,lng:70.9083,cover:'/images/11.3.jpg',short:'Golden city.',detail:'Jaisalmer desert.',best:'October to March',how:'Road and rail.',culture:'Rajasthani.',food:'Ker sangri.',tips:'Camel safari.'},
  {name:'Jodhpur',slug:'jodhpur',district:'Jodhpur',category:'City',lat:26.2389,lng:73.0243,cover:'/images/11.4.jpg',short:'Blue city.',detail:'Jodhpur fort.',best:'October to March',how:'Road, rail, air.',culture:'Rajasthani.',food:'Mirchi vada.',tips:'Mehrangarh.'},
  {name:'Pushkar',slug:'pushkar',district:'Ajmer',category:'Pilgrimage',lat:26.4898,lng:74.5511,cover:'/images/12.1.jpg',short:'Holy lake.',detail:'Pushkar lake.',best:'October to March',how:'Road.',culture:'Pilgrimage.',food:'Malpua.',tips:'Camel fair.'},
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
  console.log('Batch4 seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
