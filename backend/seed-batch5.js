const { pool } = require('./config/database');
const regions = [
 {name:'Sikkim',slug:'sikkim',type:'state',capital:'Gangtok',desc:'Himalayan paradise and monasteries.',cover:'/images/1.4.jpg'},
 {name:'Tamil Nadu',slug:'tamil-nadu',type:'state',capital:'Chennai',desc:'Temples, beaches and classical culture.',cover:'/images/2.4.jpg'},
 {name:'Telangana',slug:'telangana',type:'state',capital:'Hyderabad',desc:'Historic city and tech hub.',cover:'/images/3.4.jpg'},
 {name:'Tripura',slug:'tripura',type:'state',capital:'Agartala',desc:'Palaces and tribal culture.',cover:'/images/4.4.jpg'},
 {name:'Uttar Pradesh',slug:'uttar-pradesh',type:'state',capital:'Lucknow',desc:'Taj Mahal and spiritual cities.',cover:'/images/5.4.jpg'},
];
const dests = {
 'sikkim': [
  {name:'Gangtok',slug:'gangtok',district:'East Sikkim',category:'City',lat:27.3389,lng:88.6065,cover:'/images/6.1.jpg',short:'State capital.',detail:'Gangtok.',best:'March to June, September to November',how:'Road and air.',culture:'Sikkimese.',food:'Momos.',tips:'MG Road.'},
  {name:'Pelling',slug:'pelling',district:'West Sikkim',category:'Hill Station',lat:27.319,lng:88.236,cover:'/images/6.2.jpg',short:'Kanchenjunga views.',detail:'Pelling.',best:'March to June, September to November',how:'Road.',culture:'Nature.',food:'Local.',tips:'Skywalk.'},
  {name:'Yuksom',slug:'yuksom',district:'West Sikkim',category:'Heritage',lat:27.366,lng:88.216,cover:'/images/6.3.jpg',short:'First capital.',detail:'Yuksom.',best:'March to June',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Trekking.'},
  {name:'Lachung',slug:'lachung',district:'North Sikkim',category:'Valley',lat:27.689,lng:88.75,cover:'/images/6.4.jpg',short:'Valley.',detail:'Lachung valley.',best:'March to May',how:'Road.',culture:'Nature.',food:'Local.',tips:'Yumthang.'},
  {name:'Namchi',slug:'namchi',district:'South Sikkim',category:'Town',lat:27.166,lng:88.366,cover:'/images/7.1.jpg',short:'Pilgrimage.',detail:'Namchi.',best:'March to June',how:'Road.',culture:'Pilgrimage.',food:'Local.',tips:'Char Dham.'},
 ],
 'tamil-nadu': [
  {name:'Chennai',slug:'chennai',district:'Chennai',category:'City',lat:13.0827,lng:80.2707,cover:'/images/7.2.jpg',short:'State capital.',detail:'Chennai.',best:'November to February',how:'Road, rail, air.',culture:'Tamil.',food:'Idli.',tips:'Marina beach.'},
  {name:'Ooty',slug:'ooty',district:'Nilgiris',category:'Hill Station',lat:11.4064,lng:76.6932,cover:'/images/7.3.jpg',short:'Nilgiri hills.',detail:'Ooty.',best:'March to June',how:'Road and rail.',culture:'Nature.',food:'Varkey.',tips:'Toy train.'},
  {name:'Kodaikanal',slug:'kodaikanal',district:'Dindigul',category:'Hill Station',lat:10.2381,lng:77.4892,cover:'/images/7.4.jpg',short:'Princess of hills.',detail:'Kodaikanal.',best:'April to June',how:'Road.',culture:'Nature.',food:'Chocolate.',tips:'Lake boating.'},
  {name:'Madurai',slug:'madurai',district:'Madurai',category:'Heritage',lat:9.9252,lng:78.1198,cover:'/images/8.1.jpg',short:'Temple city.',detail:'Madurai Meenakshi.',best:'October to March',how:'Road, rail, air.',culture:'Tamil.',food:'Jigarthanda.',tips:'Night temple.'},
  {name:'Mahabalipuram',slug:'mahabalipuram',district:'Chengalpattu',category:'Heritage',lat:12.6269,lng:80.1927,cover:'/images/8.2.jpg',short:'Shore temple.',detail:'Mahabalipuram.',best:'November to February',how:'Road.',culture:'Heritage.',food:'Seafood.',tips:'UNESCO.'},
 ],
 'telangana': [
  {name:'Hyderabad',slug:'hyderabad',district:'Hyderabad',category:'City',lat:17.3850,lng:78.4867,cover:'/images/8.3.jpg',short:'City of pearls.',detail:'Hyderabad.',best:'October to March',how:'Road, rail, air.',culture:'Hyderabadi.',food:'Biryani.',tips:'Charminar.'},
  {name:'Warangal',slug:'warangal',district:'Warangal',category:'Heritage',lat:17.9784,lng:79.5941,cover:'/images/8.4.jpg',short:'Kakatiya fort.',detail:'Warangal.',best:'October to March',how:'Road and rail.',culture:'Heritage.',food:'Local.',tips:'Fort.'},
  {name:'Ramoji Film City',slug:'ramoji-film-city',district:'Hyderabad',category:'Entertainment',lat:17.2543,lng:78.6808,cover:'/images/9.1.jpg',short:'Film city.',detail:'Ramoji.',best:'October to March',how:'Road.',culture:'Entertainment.',food:'Local.',tips:'Full day.'},
  {name:'Nagarjuna Sagar',slug:'nagarjuna-sagar',district:'Nalgonda',category:'Nature',lat:16.574,lng:79.313,cover:'/images/9.2.jpg',short:'Dam.',detail:'Nagarjuna Sagar.',best:'October to February',how:'Road.',culture:'Nature.',food:'Local.',tips:'Boating.'},
  {name:'Bhadrachalam',slug:'bhadrachalam',district:'Bhadradri',category:'Pilgrimage',lat:17.666,lng:80.883,cover:'/images/9.3.jpg',short:'Rama temple.',detail:'Bhadrachalam.',best:'October to March',how:'Road.',culture:'Pilgrimage.',food:'Local.',tips:'Temple.'},
 ],
 'tripura': [
  {name:'Agartala',slug:'agartala',district:'West Tripura',category:'City',lat:23.8315,lng:91.2868,cover:'/images/9.4.jpg',short:'State capital.',detail:'Agartala.',best:'October to March',how:'Road and air.',culture:'Tripuri.',food:'Mui borok.',tips:'Ujjayanta Palace.'},
  {name:'Udaipur',slug:'udaipur-tripura',district:'Gomati',category:'Heritage',lat:23.533,lng:91.483,cover:'/images/10.1.jpg',short:'Temple town.',detail:'Udaipur Tripura.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Tripura Sundari.'},
  {name:'Jampui Hills',slug:'jampui-hills',district:'North Tripura',category:'Hill Station',lat:23.9,lng:92.283,cover:'/images/10.2.jpg',short:'Hill range.',detail:'Jampui Hills.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Orange festival.'},
  {name:'Unakoti',slug:'unakoti',district:'North Tripura',category:'Heritage',lat:24.316,lng:92.066,cover:'/images/10.3.jpg',short:'Rock carvings.',detail:'Unakoti.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Sculptures.'},
  {name:'Neermahal',slug:'neermahal',district:'Sepahijala',category:'Heritage',lat:23.5,lng:91.4,cover:'/images/10.4.jpg',short:'Water palace.',detail:'Neermahal.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Boat.'},
 ],
 'uttar-pradesh': [
  {name:'Agra',slug:'agra',district:'Agra',category:'Heritage',lat:27.1767,lng:78.0081,cover:'/images/11.1.jpg',short:'Taj Mahal.',detail:'Agra Taj Mahal.',best:'October to March',how:'Road, rail, air.',culture:'Mughal.',food:'Petha.',tips:'Sunrise.'},
  {name:'Varanasi',slug:'varanasi',district:'Varanasi',category:'Pilgrimage',lat:25.3176,lng:82.9739,cover:'/images/11.2.jpg',short:'Spiritual city.',detail:'Varanasi ghats.',best:'October to March',how:'Road, rail, air.',culture:'Spiritual.',food:'Kachori.',tips:'Ganga aarti.'},
  {name:'Lucknow',slug:'lucknow',district:'Lucknow',category:'City',lat:26.8467,lng:80.9462,cover:'/images/11.3.jpg',short:'City of nawabs.',detail:'Lucknow.',best:'October to March',how:'Road, rail, air.',culture:'Awadhi.',food:'Kebabs.',tips:'Bada Imambara.'},
  {name:'Prayagraj',slug:'prayagraj',district:'Prayagraj',category:'Pilgrimage',lat:25.4358,lng:81.8463,cover:'/images/11.4.jpg',short:'Sangam.',detail:'Prayagraj.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Local.',tips:'Kumbh.'},
  {name:'Mathura',slug:'mathura',district:'Mathura',category:'Pilgrimage',lat:27.4924,lng:77.6737,cover:'/images/12.1.jpg',short:'Krishna birthplace.',detail:'Mathura.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Peda.',tips:'Holi.'},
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
  console.log('Batch5 seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
