const { pool } = require('../config/database');
const https = require('https');
const fs = require('fs');
const path = require('path');

// Configuration
const IMAGES_BASE_DIR = path.join(__dirname, '..', 'frontend', 'images', 'destinations');
const MAX_IMAGES_PER_DESTINATION = 5;
const WIKIMEDIA_API = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'TravelMind-AI/1.0 (https://github.com/travelmind; travelmind@example.com)';

// Ensure directories exist
function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

ensureDir(IMAGES_BASE_DIR);

// Helper: HTTP request with promises
function httpRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      headers: {
        'User-Agent': USER_AGENT,
        ...options.headers
      },
      method: options.method || 'GET',
      timeout: 30000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve(data);
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data.substring(0, 200)}`));
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Request timeout')));
    if (options.body) req.write(options.body);
    req.end();
  });
}

// Search Wikimedia Commons for images
async function searchWikimedia(query, limit = 8) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    list: 'search',
    srsearch: query,
    srnamespace: 6,
    srlimit: limit,
    srprop: 'snippet|size|timestamp'
  });
  const url = `${WIKIMEDIA_API}?${params}`;
  return httpRequest(url);
}

// Get image info with thumbnail URL
async function getImageInfo(fileTitle) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: fileTitle,
    prop: 'imageinfo',
    iiprop: 'thumburl|url|size|mime|extmetadata|sha1',
    iiurlwidth: 1600,
    iiurlheight: 900
  });
  const url = `${WIKIMEDIA_API}?${params}`;
  const data = await httpRequest(url);
  const pages = data.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  return page.imageinfo?.[0] || null;
}

// Download image file using thumbnail URL ONLY
async function downloadImage(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    const req = https.request(url, {
      headers: { 'User-Agent': USER_AGENT }
    }, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Download failed: ${res.statusCode}`));
        return;
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => resolve(destPath)));
    });
    req.on('error', reject);
    req.end();
  });
}

// Sanitize filename
function sanitizeFilename(name) {
  return name.replace(/[^a-z0-9.-]/gi, '_').toLowerCase();
}

// Get destinations that still need images
async function getDestinationsNeedingImages() {
  const [rows] = await pool.execute(`
    SELECT d.id, d.name, d.slug, d.state_id, d.category, d.district, d.cover_image, d.gallery_count,
           s.name as state_name, s.slug as state_slug
    FROM destinations d
    JOIN states s ON s.id = d.state_id
    WHERE d.is_active = TRUE
      AND (d.gallery_count IS NULL OR d.gallery_count = 0 OR d.gallery_count < 3)
    ORDER BY s.name, d.name
  `);
  return rows;
}

// Build search queries for a destination
function buildSearchQueries(dest) {
  const queries = [];
  const name = dest.name;
  const state = dest.state_name;
  const category = dest.category;
  const district = dest.district;

  // Primary: destination name + state
  queries.push(`${name} ${state} India`);
  
  // Category-specific
  if (category) {
    queries.push(`${name} ${category} ${state}`);
    queries.push(`${category} ${state} India landscape`);
  }
  
  // District-specific
  if (district && district !== name) {
    queries.push(`${name} ${district} ${state}`);
  }
  
  // Known landmark overrides - comprehensive list
  const landmarkQueries = {
    'Taj Mahal': ['Taj Mahal Agra sunrise', 'Taj Mahal marble architecture'],
    'Golden Temple': ['Golden Temple Amritsar', 'Harmandir Sahib'],
    'Goa': ['Goa beach sunset', 'Goa coastline palm trees'],
    'Kerala': ['Kerala backwaters houseboat', 'Kerala landscape coconut'],
    'Rajasthan': ['Rajasthan fort palace', 'Thar desert camel'],
    'Himachal': ['Himachal Pradesh mountains', 'Himalayas landscape snow'],
    'Ladakh': ['Pangong Lake Ladakh', 'Nubra Valley sand dunes'],
    'Kashmir': ['Dal Lake Srinagar shikara', 'Kashmir valley mountains'],
    'Andaman': ['Havelock Island beach', 'Andaman coral reef'],
    'Lakshadweep': ['Kadmat Island beach', 'Lakshadweep lagoon'],
    'Coorg': ['Coorg coffee plantation', 'Abbey Falls Coorg'],
    'Munnar': ['Munnar tea garden', 'Eravikulam National Park'],
    'Ooty': ['Ooty botanical garden', 'Nilgiri mountain railway'],
    'Wayanad': ['Edakkal Caves Wayanad', 'Wayanad wildlife sanctuary'],
    'Alleppey': ['Alleppey houseboat backwaters', 'Kerala backwaters'],
    'Kaziranga': ['Kaziranga rhinoceros', 'Kaziranga national park'],
    'Majuli': ['Majuli river island', 'Majuli Assam culture'],
    'Tawang': ['Tawang Monastery', 'Tawang Arunachal mountains'],
    'Ziro': ['Ziro Valley Apatani', 'Ziro Music Festival'],
    'Gandikota': ['Gandikota canyon Pennar', 'Gandikota gorge'],
    'Araku': ['Araku Valley train', 'Borra Caves'],
    'Hampi': ['Hampi ruins Vijayanagara', 'Virupaksha Temple'],
    'Mysuru': ['Mysore Palace illumination', 'Chamundi Hills'],
    'Gokarna': ['Om Beach Gokarna', 'Kudle Beach'],
    'Chikmagalur': ['Mullayanagiri peak', 'Hebbe Falls'],
    'Manali': ['Solang Valley Manali', 'Rohtang Pass'],
    'Shimla': ['Shimla Mall Road', 'Kalka Shimla railway'],
    'Dharamshala': ['McLeod Ganj Dharamshala', 'Namgyal Monastery'],
    'Dalhousie': ['Kalatop Wildlife Sanctuary', 'Dalhousie hills'],
    'Kullu': ['Great Himalayan National Park', 'Kullu Valley'],
    'Mussoorie': ['Kempty Falls Mussoorie', 'Mussoorie hills'],
    'Nainital': ['Naini Lake Nainital', 'Nainital boating'],
    'Rishikesh': ['Lakshman Jhula Rishikesh', 'Ganga Aarti Rishikesh'],
    'Haridwar': ['Har ki Pauri Haridwar', 'Ganga Aarti Haridwar'],
    'Varanasi': ['Varanasi ghats sunrise', 'Kashi Vishwanath'],
    'Prayagraj': ['Triveni Sangam Prayagraj', 'Allahabad Fort'],
    'Agra': ['Agra Fort', 'Fatehpur Sikri'],
    'Jaipur': ['Amber Fort Jaipur', 'Hawa Mahal'],
    'Udaipur': ['Lake Palace Udaipur', 'Lake Pichola'],
    'Jodhpur': ['Mehrangarh Fort', 'Blue City Jodhpur'],
    'Jaisalmer': ['Jaisalmer Fort', 'Sam Sand Dunes'],
    'Pushkar': ['Pushkar Lake', 'Brahma Temple Pushkar'],
    'Rann of Kutch': ['White Rann of Kutch', 'Rann Utsav'],
    'Gir': ['Asiatic lion Gir', 'Gir National Park'],
    'Somnath': ['Somnath Temple', 'Somnath Gujarat'],
    'Dwarka': ['Dwarkadhish Temple', 'Dwarka Gujarat'],
    'Khajuraho': ['Khajuraho temples sculptures', 'Western Group Khajuraho'],
    'Orchha': ['Orchha Palace', 'Orchha Fort'],
    'Bandhavgarh': ['Bandhavgarh tiger', 'Bandhavgarh Fort'],
    'Pachmarhi': ['Pachmarhi Satpura', 'Bee Falls Pachmarhi'],
    'Ujjain': ['Mahakaleshwar Temple', 'Ujjain Kumbh Mela'],
    'Ajanta Ellora': ['Ajanta Caves paintings', 'Ellora Kailasa Temple'],
    'Lonavala': ['Lonavala hills', 'Bhushi Dam'],
    'Mahabaleshwar': ['Mahabaleshwar viewpoint', 'Pratapgad Fort'],
    'Mumbai': ['Gateway of India Mumbai', 'Marine Drive'],
    'Pune': ['Shaniwar Wada Pune', 'Sinhagad Fort'],
    'Hyderabad': ['Charminar Hyderabad', 'Golconda Fort'],
    'Warangal': ['Warangal Fort', 'Thousand Pillar Temple'],
    'Nagarjuna Sagar': ['Nagarjuna Sagar Dam', 'Ethipothala Falls'],
    'Ramoji Film City': ['Ramoji Film City', 'Film City Hyderabad'],
    'Bhadrachalam': ['Bhadrachalam Temple', 'Godavari River'],
    'Chennai': ['Marina Beach Chennai', 'Kapaleeshwarar Temple'],
    'Madurai': ['Meenakshi Temple Madurai', 'Madurai gopuram'],
    'Mahabalipuram': ['Shore Temple Mahabalipuram', 'Arjuna Penance'],
    'Kodaikanal': ['Kodaikanal Lake', 'Kodaikanal hills'],
    'Kochi': ['Chinese Fishing Nets Kochi', 'Fort Kochi'],
    'Varkala': ['Varkala Cliff Beach', 'Janardhana Temple'],
    'Kumarakom': ['Kumarakom Bird Sanctuary', 'Vembanad Lake'],
    'Thekkady': ['Periyar Wildlife Sanctuary', 'Periyar Lake'],
    'Bangalore': ['Bangalore Palace', 'Lalbagh Botanical Garden'],
    'Pondicherry': ['Pondicherry Beach', 'Auroville Matrimandir'],
    'Auroville': ['Matrimandir Auroville', 'Auroville Community'],
    'Kanchipuram': ['Kanchipuram Temples', 'Kailasanathar Temple'],
    'Vellore': ['Vellore Fort', 'Golden Temple Vellore'],
    'Tirupati': ['Tirumala Venkateswara Temple', 'Tirupati Laddu'],
    'Vijayawada': ['Kanaka Durga Temple', 'Prakasam Barrage'],
    'Visakhapatnam': ['Visakhapatnam Beach', 'Araku Valley'],
    'Araku': ['Araku Valley Train', 'Borra Caves'],
    'Srisailam': ['Srisailam Temple', 'Srisailam Dam'],
    'Amaravati': ['Amaravati Stupa', 'Amaravati Capital'],
    'Kurnool': ['Belum Caves', 'Oravakallu Rock Garden'],
    'Anantapur': ['Lepakshi Temple', 'Veerabhadra Temple'],
    'Kadapa': ['Gandikota Canyon', 'Sidhout Fort'],
    'Nellore': ['Pulicat Lake', 'Nelapattu Bird Sanctuary'],
    'Kakinada': ['Coringa Wildlife Sanctuary', 'Hope Island'],
    'Rajahmundry': ['Godavari Bridge', 'Papi Hills'],
    'Guntur': ['Kotappakonda', 'Amaravati Stupa'],
    'Chittoor': ['Horsley Hills', 'Kaundinya Wildlife Sanctuary'],
    'Bhopal': ['Upper Lake Bhopal', 'Van Vihar National Park'],
    'Indore': ['Rajwada Palace', 'Sarafa Bazaar'],
    'Gwalior': ['Gwalior Fort', 'Jai Vilas Palace'],
    'Jabalpur': ['Marble Rocks Bhedaghat', 'Dhuandhar Falls'],
    'Rewa': ['White Tiger Safari', 'Rewa Fort'],
    'Satna': ['Maihar Temple', 'Chitrakoot'],
    'Sagar': ['Lakha Banjara Lake', 'Rahatgarh Fort'],
    'Chhatarpur': ['Khajuraho Temples', 'Panna National Park'],
    'Panna': ['Panna National Park', 'Ken River'],
    'Shivpuri': ['Madhav National Park', 'Chhatri'],
    'Vidisha': ['Udayagiri Caves', 'Heliodorus Pillar'],
    'Raisen': ['Bhimbetka Rock Shelters', 'Sanchi Stupa'],
    'Sehore': ['Sehore Fort', 'Ganesh Temple'],
    'Dindori': ['Dindori Fort', 'Narmada River'],
    'Shahdol': ['Virateshwar Temple', 'Shahdol'],
    'Amarkantak': ['Narmada Origin', 'Amarkantak Temple'],
    'Umaria': ['Bandhavgarh National Park', 'Umaria'],
    'Katni': ['Vijayraghavgarh Fort', 'Katni'],
    'Narsinghpur': ['Narsinghpur Fort', 'Narmada River'],
    'Bhimbetka': ['Bhimbetka Rock Shelters', 'Cave paintings'],
    'Sanchi': ['Sanchi Stupa', 'Buddhist monuments'],
    'Bhojpur': ['Bhojpur Temple', 'Bhojeshwar Temple'],
    'Udayagiri': ['Udayagiri Caves', 'Gupta sculptures'],
    'Maheshwar': ['Maheshwar Fort', 'Ahilya Fort'],
    'Omkareshwar': ['Omkareshwar Jyotirlinga', 'Narmada River'],
    'Mandu': ['Mandu Fort', 'Jahaz Mahal'],
    'Burhanpur': ['Asirgarh Fort', 'Shahi Qila'],
    'Chanderi': ['Chanderi Fort', 'Chanderi Sarees'],
    'Datia': ['Datia Palace', 'Pitambara Peeth'],
    'Guna': ['Guna Fort', 'Bajrangarh Fort'],
    'Ashoknagar': ['Chanderi Fort', 'Jain Temples'],
    'Sheopur': ['Kuno National Park', 'Sheopur Fort'],
    'Morena': ['Bateshwar Temples', 'Mitawali'],
    'Bhind': ['Ater Fort', 'Chambal River'],
    'Shivpuri': ['Madhav National Park', 'George Castle'],
    'Gwalior': ['Gwalior Fort', 'Sas Bahu Temple'],
    'Tikamgarh': ['Orchha Fort', 'Garhkundar Fort'],
    'Chhatarpur': ['Khajuraho Temples', 'Panna National Park'],
    'Panna': ['Panna Tiger Reserve', 'Ken River'],
    'Sagar': ['Rahatgarh Falls', 'Garhakota Fort'],
    'Damoh': ['Singorgarh Fort', 'Nohleshwar Temple'],
    'Katni': ['Vijayraghavgarh Fort', 'Bahoriband'],
    'Rewa': ['White Tiger', 'Govindgarh Palace'],
    'Satna': ['Maihar Temple', 'Chitrakoot'],
    'Sidhi': ['Sanjay National Park', 'Sidhi'],
    'Singrauli': ['Rihand Dam', 'Singrauli'],
    'Shahdol': ['Virateshwar Temple', 'Shahdol'],
    'Amarkantak': ['Narmada Origin', 'Amarkantak Temple'],
    'Umaria': ['Bandhavgarh National Park', 'Umaria'],
    'Anuppur': ['Amarkantak', 'Narmada River'],
    'Dindori': ['Dindori Fort', 'Narmada River'],
    'Mandla': ['Kanha Tiger Reserve', 'Mandla Fort'],
    'Balaghat': ['Kanha National Park', 'Balaghat Fort'],
    'Seoni': ['Pench National Park', 'Seoni Hills'],
    'Chhindwara': ['Patalkot Valley', 'Tamia Hills'],
    'Betul': ['Muktagiri Jain Temple', 'Satpura Range'],
    'Harda': ['Harda Fort', 'Narmada River'],
    'Hoshangabad': ['Pachmarhi Hill Station', 'Satpura National Park'],
    'Khandwa': ['Omkareshwar Jyotirlinga', 'Nav Chandi Devi'],
    'Burhanpur': ['Asirgarh Fort', 'Shahi Qila'],
    'Khargone': ['Maheshwar Fort', 'Omkareshwar Temple'],
    'Barwani': ['Barwani Palace', 'Rajghat'],
    'Dewas': ['Chamunda Mata Temple', 'Kavadiya Hills'],
    'Ujjain': ['Mahakaleshwar Jyotirlinga', 'Kal Bhairav Temple'],
    'Indore': ['Rajwada Palace', 'Lal Bagh Palace'],
    'Shajapur': ['Shajapur Fort', 'Maksi Jain Temple'],
    'Rajgarh': ['Narsinghgarh Fort', 'Rajgarh Palace'],
    'Sehore': ['Sehore Fort', 'Ganesh Temple'],
    'Raisen': ['Bhimbetka Rock Shelters', 'Sanchi Stupa'],
    'Vidisha': ['Udayagiri Caves', 'Heliodorus Pillar'],
    'Bhopal': ['Upper Lake', 'Van Vihar National Park'],
    'Kavaratti': ['Kavaratti Island Lakshadweep', 'Kavaratti Beach'],
    'Minicoy': ['Minicoy Island Lakshadweep', 'Minicoy Lighthouse'],
    'Bangaram': ['Bangaram Island Lakshadweep', 'Bangaram Beach'],
    'Agatti': ['Agatti Island Lakshadweep', 'Agatti Beach'],
    'Kadmat': ['Kadmat Island Lakshadweep', 'Kadmat Beach'],
    'Daman': ['Daman Beach', 'Devka Beach'],
    'Diu': ['Diu Beach', 'Nagoa Beach'],
    'Silvassa': ['Silvassa Dadra Nagar Haveli', 'Vanganga Garden'],
    'Dudhni': ['Dudhni Lake', 'Dudhni Lake Silvassa'],
    'Jampore': ['Jampore Beach Daman', 'Jampore Beach'],
    'Port Blair': ['Port Blair Andaman', 'Cellular Jail'],
    'Havelock': ['Havelock Island Andaman', 'Radhanagar Beach'],
    'Neil': ['Neil Island Andaman', 'Bharatpur Beach'],
    'Baratang': ['Baratang Island Andaman', 'Limestone Caves'],
    'Ross': ['Ross Island Andaman', 'Ross Island Ruins'],
    'Vijayawada': ['Prakasam Barrage', 'Kanaka Durga Temple'],
    'Visakhapatnam': ['Visakhapatnam Beach', 'Kailasagiri'],
    'Araku': ['Araku Valley', 'Borra Caves'],
    'Tirupati': ['Tirumala Temple', 'Venkateswara Temple'],
    'Srisailam': ['Srisailam Temple', 'Srisailam Dam'],
    'Amaravati': ['Amaravati Stupa', 'Amaravati Capital'],
    'Kurnool': ['Belum Caves', 'Oravakallu Rock Garden'],
    'Anantapur': ['Lepakshi Temple', 'Veerabhadra Temple'],
    'Kadapa': ['Gandikota Canyon', 'Sidhout Fort'],
    'Nellore': ['Pulicat Lake', 'Nelapattu Bird Sanctuary'],
    'Kakinada': ['Coringa Wildlife Sanctuary', 'Hope Island'],
    'Rajahmundry': ['Godavari Bridge', 'Papi Hills'],
    'Guntur': ['Kotappakonda', 'Amaravati Stupa'],
    'Ongole': ['Vodarevu Beach', 'Chennakesava Temple'],
    'Kavali': ['Udayagiri Fort', 'Kavali'],
    'Chittoor': ['Horsley Hills', 'Kaundinya Wildlife Sanctuary'],
  };

  if (landmarkQueries[name]) {
    queries.unshift(...landmarkQueries[name]);
  }

  return queries;
}

// Process a single destination
async function processDestination(dest) {
  console.log(`\nProcessing: ${dest.name} (${dest.state_name})`);
  
  const stateDir = path.join(IMAGES_BASE_DIR, dest.state_slug);
  const destDir = path.join(stateDir, dest.slug);
  ensureDir(destDir);

  const queries = buildSearchQueries(dest);
  let downloaded = 0;
  const imageRecords = [];

  for (const query of queries) {
    if (downloaded >= MAX_IMAGES_PER_DESTINATION) break;
    
    try {
      console.log(`  Searching: "${query}"`);
      const searchResult = await searchWikimedia(query, 5);
      const results = searchResult.query?.search || [];
      
      for (const result of results) {
        if (downloaded >= MAX_IMAGES_PER_DESTINATION) break;
        
        const fileTitle = result.title;
        const info = await getImageInfo(fileTitle);
        if (!info) continue;
        
        // MUST have thumbnail URL
        if (!info.thumburl) {
          console.log(`    Skipping ${fileTitle}: No thumbnail URL`);
          continue;
        }
        
        // Check license
        const extMeta = info.extmetadata || {};
        const license = extMeta.LicenseShortName?.value || extMeta.License?.value || '';
        const allowedLicenses = ['CC BY', 'CC BY-SA', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'Public Domain', 'CC0'];
        const isAllowed = allowedLicenses.some(l => license.includes(l));
        
        if (!isAllowed) {
          console.log(`    Skipping ${fileTitle}: License "${license}" not allowed`);
          continue;
        }
        
        // Check image size
        if (info.width < 800 || info.height < 600) {
          console.log(`    Skipping ${fileTitle}: Too small (${info.width}x${info.height})`);
          continue;
        }
        
        // Use thumbnail URL for download
        const downloadUrl = info.thumburl;
        const ext = '.jpg';
        const filename = `${sanitizeFilename(dest.name)}_${downloaded + 1}${ext}`;
        const localPath = path.join(destDir, filename);
        const relativePath = `/images/destinations/${dest.state_slug}/${dest.slug}/${filename}`;
        
        try {
          console.log(`    Downloading: ${fileTitle} (${info.width}x${info.height}) [${license}]`);
          await downloadImage(downloadUrl, localPath);
          
          const stats = fs.statSync(localPath);
          
          // Build attribution
          const artist = extMeta.Artist?.value || 'Unknown';
          const credit = extMeta.Credit?.value || '';
          const licenseName = license;
          const licenseUrl = extMeta.LicenseUrl?.value || `https://creativecommons.org/licenses/by-sa/4.0/`;
          const commonsPage = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileTitle.replace('File:', ''))}`;
          
          const attributionText = credit 
            ? `${fileTitle} by ${artist} (${licenseName})`
            : `${fileTitle} by ${artist} (${licenseName})`;
          
          const record = {
            destination_id: dest.id,
            image_path: relativePath,
            image_alt: `${dest.name}, ${dest.state_name} - ${fileTitle.replace('File:', '').replace(/_/g, ' ')}`,
            display_order: downloaded,
            source_url: commonsPage,
            photographer: artist.substring(0, 500),
            license_name: licenseName,
            license_url: licenseUrl,
            attribution_text: attributionText,
            date_accessed: new Date().toISOString().split('T')[0],
            is_cover: downloaded === 0,
            image_type: downloaded === 0 ? 'cover' : 'gallery',
            width: info.width,
            height: info.height,
            file_size: stats.size,
            mime_type: info.mime
          };
          
          imageRecords.push(record);
          downloaded++;
          console.log(`    ✓ Saved as ${filename}`);
          
          await new Promise(r => setTimeout(r, 300));
        } catch (err) {
          console.error(`    ✗ Download failed: ${err.message}`);
        }
      }
    } catch (err) {
      console.error(`  Search error for "${query}": ${err.message}`);
    }
  }
  
  return imageRecords;
}

// Save image records to database
async function saveImageRecords(records) {
  if (records.length === 0) return;
  
  for (const record of records) {
    await pool.execute(`
      INSERT INTO destination_images 
      (destination_id, image_path, image_alt, display_order, source_url, photographer, 
       license_name, license_url, attribution_text, date_accessed, is_cover, image_type,
       width, height, file_size, mime_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      record.destination_id, record.image_path, record.image_alt, record.display_order,
      record.source_url, record.photographer, record.license_name, record.license_url,
      record.attribution_text, record.date_accessed, record.is_cover, record.image_type,
      record.width, record.height, record.file_size, record.mime_type
    ]);
  }
  
  const destId = records[0].destination_id;
  const coverRecord = records.find(r => r.is_cover);
  await pool.execute(`
    UPDATE destinations 
    SET gallery_count = ?, cover_image = COALESCE(?, cover_image)
    WHERE id = ?
  `, [records.length, coverRecord?.image_path || null, destId]);
}

// Main function
async function main() {
  console.log('=== TravelMind AI - Destination Image Gallery Upgrade (Resume) ===');
  console.log('Starting image sourcing from Wikimedia Commons...\n');
  
  const destinations = await getDestinationsNeedingImages();
  console.log(`Found ${destinations.length} destinations needing images`);
  
  let totalImages = 0;
  let processed = 0;
  let failed = 0;
  
  for (const dest of destinations) {
    try {
      const records = await processDestination(dest);
      if (records.length > 0) {
        await saveImageRecords(records);
        totalImages += records.length;
        console.log(`  ✓ ${dest.name}: ${records.length} images saved`);
      } else {
        console.log(`  ⚠ ${dest.name}: No suitable images found`);
        failed++;
      }
      processed++;
      
      if (processed % 10 === 0) {
        console.log(`\n--- Progress: ${processed}/${destinations.length} destinations, ${totalImages} images ---\n`);
      }
      
      await new Promise(r => setTimeout(r, 800));
    } catch (err) {
      console.error(`  ✗ ${dest.name}: ${err.message}`);
      failed++;
    }
  }
  
  console.log('\n=== SUMMARY ===');
  console.log(`Destinations processed: ${processed}`);
  console.log(`Destinations with images: ${processed - failed}`);
  console.log(`Destinations failed: ${failed}`);
  console.log(`Total images downloaded: ${totalImages}`);
  console.log(`Images per destination (avg): ${(totalImages / (processed - failed) || 0).toFixed(1)}`);
  
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });