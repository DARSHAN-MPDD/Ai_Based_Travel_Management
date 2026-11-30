const { pool } = require('./config/database');
const regions = [
 {name:'Uttarakhand',slug:'uttarakhand',type:'state',capital:'Dehradun',desc:'Himalayas, yoga and pilgrimage.',cover:'/images/1.4.jpg'},
 {name:'West Bengal',slug:'west-bengal',type:'state',capital:'Kolkata',desc:'Culture, tea gardens and Sundarbans.',cover:'/images/2.4.jpg'},
 {name:'Andaman and Nicobar Islands',slug:'andaman-nicobar',type:'union territory',capital:'Port Blair',desc:'Tropical islands and coral reefs.',cover:'/images/3.4.jpg'},
 {name:'Chandigarh',slug:'chandigarh',type:'union territory',capital:'Chandigarh',desc:'Planned city and gardens.',cover:'/images/4.4.jpg'},
 {name:'Dadra and Nagar Haveli and Daman and Diu',slug:'dadra-nagar-haveli-daman-diu',type:'union territory',capital:'Daman',desc:'Coastal union territory.',cover:'/images/5.4.jpg'},
 {name:'Delhi',slug:'delhi',type:'union territory',capital:'New Delhi',desc:'Capital territory with monuments.',cover:'/images/6.4.jpg'},
 {name:'Jammu and Kashmir',slug:'jammu-kashmir',type:'union territory',capital:'Srinagar',desc:'Valleys, lakes and mountains.',cover:'/images/7.4.jpg'},
 {name:'Ladakh',slug:'ladakh',type:'union territory',capital:'Leh',desc:'High-altitude desert and monasteries.',cover:'/images/8.4.jpg'},
 {name:'Lakshadweep',slug:'lakshadweep',type:'union territory',capital:'Kavaratti',desc:'Coral islands and lagoons.',cover:'/images/9.4.jpg'},
 {name:'Puducherry',slug:'puducherry',type:'union territory',capital:'Puducherry',desc:'French colonial charm and beaches.',cover:'/images/10.4.jpg'},
];
const dests = {
 'uttarakhand': [
  {name:'Dehradun',slug:'dehradun',district:'Dehradun',category:'City',lat:30.3165,lng:78.0322,cover:'/images/11.1.jpg',short:'State capital.',detail:'Dehradun.',best:'March to June',how:'Road, rail, air.',culture:'Garhwali.',food:'Kafuli.',tips:'Robbers Cave.'},
  {name:'Rishikesh',slug:'rishikesh',district:'Dehradun',category:'Pilgrimage',lat:30.0869,lng:78.2676,cover:'/images/11.2.jpg',short:'Yoga capital.',detail:'Rishikesh.',best:'September to November',how:'Road and rail.',culture:'Spiritual.',food:'Local.',tips:'Rafting.'},
  {name:'Nainital',slug:'nainital',district:'Nainital',category:'Hill Station',lat:29.3803,lng:79.4636,cover:'/images/11.3.jpg',short:'Lake city.',detail:'Nainital.',best:'March to June',how:'Road.',culture:'Kumaoni.',food:'Baal mithai.',tips:'Boating.'},
  {name:'Mussoorie',slug:'mussoorie',district:'Dehradun',category:'Hill Station',lat:30.455,lng:78.078,cover:'/images/11.4.jpg',short:'Queen of hills.',detail:'Mussoorie.',best:'March to June',how:'Road.',culture:'Colonial.',food:'Local.',tips:'Mall Road.'},
  {name:'Haridwar',slug:'haridwar',district:'Haridwar',category:'Pilgrimage',lat:29.9457,lng:78.1642,cover:'/images/12.1.jpg',short:'Ganga aarti.',detail:'Haridwar.',best:'October to March',how:'Road and rail.',culture:'Pilgrimage.',food:'Local.',tips:'Har ki Pauri.'},
 ],
 'west-bengal': [
  {name:'Kolkata',slug:'kolkata',district:'Kolkata',category:'City',lat:22.5726,lng:88.3639,cover:'/images/12.2.jpg',short:'Cultural capital.',detail:'Kolkata.',best:'October to March',how:'Road, rail, air.',culture:'Bengali.',food:'Rosogolla.',tips:'Victoria Memorial.'},
  {name:'Darjeeling',slug:'darjeeling',district:'Darjeeling',category:'Hill Station',lat:27.0410,lng:88.2663,cover:'/images/12.3.jpg',short:'Tea hills.',detail:'Darjeeling.',best:'March to May, September to November',how:'Road and rail.',culture:'Gorkha.',food:'Momos.',tips:'Toy train.'},
  {name:'Sundarbans',slug:'sundarbans',district:'South 24 Parganas',category:'Nature',lat:21.9497,lng:89.1833,cover:'/images/12.4.jpg',short:'Mangrove forest.',detail:'Sundarbans.',best:'November to February',how:'Road and boat.',culture:'Nature.',food:'Local.',tips:'Tiger reserve.'},
  {name:'Siliguri',slug:'siliguri',district:'Darjeeling',category:'City',lat:26.7271,lng:88.3953,cover:'/images/1.1.jpg',short:'Gateway to Northeast.',detail:'Siliguri.',best:'October to March',how:'Road, rail, air.',culture:'Bengali.',food:'Local.',tips:'Shopping.'},
  {name:'Shantiniketan',slug:'shantiniketan',district:'Birbhum',category:'Heritage',lat:23.678,lng:87.659,cover:'/images/1.2.jpg',short:'Tagore town.',detail:'Shantiniketan.',best:'November to March',how:'Road and rail.',culture:'Heritage.',food:'Local.',tips:'Visva Bharati.'},
 ],
 'andaman-nicobar': [
  {name:'Port Blair',slug:'port-blair',district:'South Andaman',category:'City',lat:11.6234,lng:92.7265,cover:'/images/1.3.jpg',short:'Capital.',detail:'Port Blair.',best:'October to May',how:'Air and sea.',culture:'Islander.',food:'Seafood.',tips:'Cellular Jail.'},
  {name:'Havelock Island',slug:'havelock-island',district:'South Andaman',category:'Beach',lat:12.0,lng:92.98,cover:'/images/1.4.jpg',short:'Radhanagar beach.',detail:'Havelock.',best:'October to May',how:'Ferry.',culture:'Nature.',food:'Seafood.',tips:'Scuba.'},
  {name:'Neil Island',slug:'neil-island',district:'South Andaman',category:'Beach',lat:11.83,lng:93.05,cover:'/images/2.1.jpg',short:'Coral island.',detail:'Neil Island.',best:'October to May',how:'Ferry.',culture:'Nature.',food:'Seafood.',tips:'Cycling.'},
  {name:'Baratang Island',slug:'baratang-island',district:'Middle Andaman',category:'Nature',lat:12.12,lng:92.78,cover:'/images/2.2.jpg',short:'Limestone caves.',detail:'Baratang.',best:'October to May',how:'Road and boat.',culture:'Nature.',food:'Local.',tips:'Mud volcano.'},
  {name:'Ross Island',slug:'ross-island',district:'South Andaman',category:'Heritage',lat:11.67,lng:92.75,cover:'/images/2.3.jpg',short:'Historic island.',detail:'Ross Island.',best:'October to May',how:'Ferry.',culture:'Heritage.',food:'Local.',tips:'Ruins.'},
 ],
 'chandigarh': [
  {name:'Rock Garden',slug:'rock-garden',district:'Chandigarh',category:'Garden',lat:30.752,lng:76.810,cover:'/images/2.4.jpg',short:'Sculpture garden.',detail:'Rock Garden.',best:'October to March',how:'Road.',culture:'Art.',food:'Local.',tips:'Photography.'},
  {name:'Sukhna Lake',slug:'sukhna-lake',district:'Chandigarh',category:'Nature',lat:30.742,lng:76.818,cover:'/images/3.1.jpg',short:'Lake.',detail:'Sukhna Lake.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Boating.'},
  {name:'Rose Garden',slug:'rose-garden',district:'Chandigarh',category:'Garden',lat:30.748,lng:76.782,cover:'/images/3.2.jpg',short:'Rose garden.',detail:'Zakir Hussain Rose Garden.',best:'February to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Bloom season.'},
  {name:'Capitol Complex',slug:'capitol-complex',district:'Chandigarh',category:'Heritage',lat:30.758,lng:76.804,cover:'/images/3.3.jpg',short:'Le Corbusier.',detail:'Capitol Complex.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Guided tour.'},
  {name:'Sector 17 Plaza',slug:'sector-17-plaza',district:'Chandigarh',category:'Shopping',lat:30.739,lng:76.783,cover:'/images/3.4.jpg',short:'Shopping plaza.',detail:'Sector 17.',best:'October to March',how:'Road.',culture:'Urban.',food:'Local.',tips:'Shopping.'},
 ],
 'dadra-nagar-haveli-daman-diu': [
  {name:'Daman',slug:'daman',district:'Daman',category:'Beach',lat:20.414,lng:72.833,cover:'/images/4.1.jpg',short:'Coastal town.',detail:'Daman.',best:'October to March',how:'Road.',culture:'Portuguese.',food:'Seafood.',tips:'Forts.'},
  {name:'Diu',slug:'diu',district:'Diu',category:'Beach',lat:20.714,lng:70.987,cover:'/images/4.2.jpg',short:'Island town.',detail:'Diu.',best:'October to March',how:'Road and air.',culture:'Portuguese.',food:'Seafood.',tips:'Fort.'},
  {name:'Silvassa',slug:'silvassa',district:'Dadra and Nagar Haveli',category:'City',lat:20.276,lng:73.0,cover:'/images/4.3.jpg',short:'Capital.',detail:'Silvassa.',best:'October to March',how:'Road.',culture:'Tribal.',food:'Local.',tips:'Lion safari.'},
  {name:'Dudhni Lake',slug:'dudhni-lake',district:'Dadra and Nagar Haveli',category:'Nature',lat:20.25,lng:73.05,cover:'/images/4.4.jpg',short:'Lake.',detail:'Dudhni Lake.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Boating.'},
  {name:'Jampore Beach',slug:'jampore-beach',district:'Daman',category:'Beach',lat:20.38,lng:72.85,cover:'/images/5.1.jpg',short:'Beach.',detail:'Jampore Beach.',best:'October to March',how:'Road.',culture:'Coastal.',food:'Seafood.',tips:'Sunset.'},
 ],
 'delhi': [
  {name:'Red Fort',slug:'red-fort',district:'Central Delhi',category:'Heritage',lat:28.6562,lng:77.2410,cover:'/images/5.2.jpg',short:'Mughal fort.',detail:'Red Fort.',best:'October to March',how:'Road, rail, metro.',culture:'Mughal.',food:'Chandni Chowk.',tips:'Light show.'},
  {name:'Qutub Minar',slug:'qutub-minar',district:'South Delhi',category:'Heritage',lat:28.5245,lng:77.1855,cover:'/images/5.3.jpg',short:'Minaret.',detail:'Qutub Minar.',best:'October to March',how:'Metro.',culture:'Heritage.',food:'Local.',tips:'UNESCO.'},
  {name:'India Gate',slug:'india-gate',district:'Central Delhi',category:'Monument',lat:28.6129,lng:77.2295,cover:'/images/5.4.jpg',short:'War memorial.',detail:'India Gate.',best:'October to March',how:'Road/metro.',culture:'National.',food:'Local.',tips:'Evening.'},
  {name:'Lotus Temple',slug:'lotus-temple',district:'South Delhi',category:'Architecture',lat:28.5535,lng:77.2588,cover:'/images/6.1.jpg',short:'Bahai temple.',detail:'Lotus Temple.',best:'October to March',how:'Metro.',culture:'Spiritual.',food:'Local.',tips:'Quiet.'},
  {name:'Humayun Tomb',slug:'humayun-tomb',district:'Central Delhi',category:'Heritage',lat:28.5933,lng:77.2507,cover:'/images/6.2.jpg',short:'Mughal tomb.',detail:'Humayun Tomb.',best:'October to March',how:'Metro.',culture:'Heritage.',food:'Local.',tips:'Garden.'},
 ],
 'jammu-kashmir': [
  {name:'Srinagar',slug:'srinagar',district:'Srinagar',category:'City',lat:34.0837,lng:74.7973,cover:'/images/6.3.jpg',short:'Lake city.',detail:'Srinagar.',best:'April to October',how:'Road and air.',culture:'Kashmiri.',food:'Wazwan.',tips:'Shikara.'},
  {name:'Gulmarg',slug:'gulmarg',district:'Baramulla',category:'Hill Station',lat:34.048,lng:74.38,cover:'/images/6.4.jpg',short:'Meadow.',detail:'Gulmarg.',best:'December to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Skiing.'},
  {name:'Pahalgam',slug:'pahalgam',district:'Anantnag',category:'Valley',lat:34.016,lng:75.315,cover:'/images/7.1.jpg',short:'Valley.',detail:'Pahalgam.',best:'April to October',how:'Road.',culture:'Nature.',food:'Local.',tips:'Trekking.'},
  {name:'Jammu',slug:'jammu',district:'Jammu',category:'City',lat:32.7266,lng:74.8570,cover:'/images/7.2.jpg',short:'Temple city.',detail:'Jammu.',best:'October to March',how:'Road, rail, air.',culture:'Dogra.',food:'Rajma.',tips:'Vaishno Devi.'},
  {name:'Patnitop',slug:'patnitop',district:'Udhampur',category:'Hill Station',lat:33.083,lng:75.333,cover:'/images/7.3.jpg',short:'Hill station.',detail:'Patnitop.',best:'May to June, December to January',how:'Road.',culture:'Nature.',food:'Local.',tips:'Paragliding.'},
 ],
 'ladakh': [
  {name:'Leh',slug:'leh',district:'Leh',category:'City',lat:34.1526,lng:77.5771,cover:'/images/7.4.jpg',short:'Capital.',detail:'Leh.',best:'June to September',how:'Road and air.',culture:'Ladakhi.',food:'Thukpa.',tips:'Acclimatize.'},
  {name:'Pangong Lake',slug:'pangong-lake',district:'Leh',category:'Nature',lat:33.95,lng:78.65,cover:'/images/8.1.jpg',short:'Lake.',detail:'Pangong.',best:'May to September',how:'Road.',culture:'Nature.',food:'Local.',tips:'Permit.'},
  {name:'Nubra Valley',slug:'nubra-valley',district:'Leh',category:'Valley',lat:34.7,lng:77.5,cover:'/images/8.2.jpg',short:'Valley.',detail:'Nubra.',best:'May to September',how:'Road.',culture:'Nature.',food:'Local.',tips:'Camel ride.'},
  {name:'Khardung La',slug:'khardung-la',district:'Leh',category:'Pass',lat:34.28,lng:77.59,cover:'/images/8.3.jpg',short:'High pass.',detail:'Khardung La.',best:'May to September',how:'Road.',culture:'Adventure.',food:'Local.',tips:'Altitude.'},
  {name:'Tso Moriri',slug:'tso-moriri',district:'Leh',category:'Nature',lat:32.9,lng:78.3,cover:'/images/8.4.jpg',short:'Lake.',detail:'Tso Moriri.',best:'May to September',how:'Road.',culture:'Nature.',food:'Local.',tips:'Permit.'},
 ],
 'lakshadweep': [
  {name:'Kavaratti',slug:'kavaratti',district:'Lakshadweep',category:'Island',lat:10.5667,lng:72.6167,cover:'/images/9.1.jpg',short:'Capital.',detail:'Kavaratti.',best:'October to May',how:'Air and sea.',culture:'Islander.',food:'Seafood.',tips:'Water sports.'},
  {name:'Agatti',slug:'agatti',district:'Lakshadweep',category:'Island',lat:10.85,lng:72.18,cover:'/images/9.2.jpg',short:'Airport island.',detail:'Agatti.',best:'October to May',how:'Air.',culture:'Nature.',food:'Seafood.',tips:'Snorkeling.'},
  {name:'Bangaram',slug:'bangaram',district:'Lakshadweep',category:'Island',lat:10.93,lng:72.28,cover:'/images/9.3.jpg',short:'Resort island.',detail:'Bangaram.',best:'October to May',how:'Boat.',culture:'Nature.',food:'Seafood.',tips:'Diving.'},
  {name:'Kadmat',slug:'kadmat',district:'Lakshadweep',category:'Island',lat:11.22,lng:72.78,cover:'/images/9.4.jpg',short:'Coral island.',detail:'Kadmat.',best:'October to May',how:'Boat.',culture:'Nature.',food:'Seafood.',tips:'Kayaking.'},
  {name:'Minicoy',slug:'minicoy',district:'Lakshadweep',category:'Island',lat:8.28,lng:73.05,cover:'/images/10.1.jpg',short:'Southern island.',detail:'Minicoy.',best:'October to May',how:'Boat.',culture:'Maldivian.',food:'Seafood.',tips:'Lighthouse.'},
 ],
 'puducherry': [
  {name:'Puducherry',slug:'puducherry-city',district:'Puducherry',category:'City',lat:11.9416,lng:79.8083,cover:'/images/10.2.jpg',short:'French town.',detail:'Puducherry.',best:'October to March',how:'Road.',culture:'French.',food:'French-Indian.',tips:'Promenade.'},
  {name:'Auroville',slug:'auroville',district:'Villupuram',category:'Community',lat:12.007,lng:79.81,cover:'/images/10.3.jpg',short:'Experimental township.',detail:'Auroville.',best:'October to March',how:'Road.',culture:'Spiritual.',food:'Local.',tips:'Matrimandir.'},
  {name:'Paradise Beach',slug:'paradise-beach',district:'Puducherry',category:'Beach',lat:11.88,lng:79.82,cover:'/images/10.4.jpg',short:'Beach.',detail:'Paradise Beach.',best:'October to March',how:'Boat.',culture:'Coastal.',food:'Seafood.',tips:'Ferry.'},
  {name:'Arikamedu',slug:'arikamedu',district:'Puducherry',category:'Heritage',lat:11.92,lng:79.83,cover:'/images/11.1.jpg',short:'Roman port.',detail:'Arikamedu.',best:'October to March',how:'Road.',culture:'Heritage.',food:'Local.',tips:'Ruins.'},
  {name:'Ousteri Lake',slug:'ousteri-lake',district:'Puducherry',category:'Nature',lat:11.95,lng:79.77,cover:'/images/11.2.jpg',short:'Lake.',detail:'Ousteri Lake.',best:'October to March',how:'Road.',culture:'Nature.',food:'Local.',tips:'Birdwatching.'},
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
  console.log('Batch6 seed done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
