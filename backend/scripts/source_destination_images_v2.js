const { pool } = require('../config/database');
const https = require('https');
const fs = require('fs');
const path = require('path');

// Configuration
const IMAGES_BASE_DIR = path.join(__dirname, '..', 'frontend', 'images', 'destinations');
const MAX_IMAGES_PER_DESTINATION = 5; // 1 cover + 4 gallery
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
    srnamespace: 6, // File namespace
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
    iiprop: 'url|thumburl|size|mime|extmetadata|sha1',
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

// Download image file using thumbnail URL
async function downloadImage(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    const req = https.request(url, {
      headers: { 
        'User-Agent': USER_AGENT,
        'Referer': 'https://commons.wikimedia.org/'
      }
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

// Get destinations from database
async function getDestinations() {
  const [rows] = await pool.execute(`
    SELECT d.id, d.name, d.slug, d.state_id, d.category, d.district, d.cover_image,
           s.name as state_name, s.slug as state_slug
    FROM destinations d
    JOIN states s ON s.id = d.state_id
    WHERE d.is_active = TRUE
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
  
  // Known landmark overrides
  const landmarkQueries = {
    'Taj Mahal': ['Taj Mahal Agra sunrise', 'Taj Mahal marble'],
    'Golden Temple': ['Golden Temple Amritsar', 'Harmandir Sahib'],
    'Goa': ['Goa beach sunset', 'Goa coastline'],
    'Kerala': ['Kerala backwaters houseboat', 'Kerala landscape'],
    'Rajasthan': ['Rajasthan fort palace', 'Thar desert'],
    'Himachal': ['Himachal Pradesh mountains', 'Himalayas landscape'],
    'Ladakh': ['Pangong Lake Ladakh', 'Nubra Valley'],
    'Kashmir': ['Dal Lake Srinagar', 'Kashmir valley'],
    'Andaman': ['Havelock Island beach', 'Andaman coral reef'],
    'Lakshadweep': ['Kadmat Island beach', 'Lakshadweep lagoon'],
    'Coorg': ['Coorg coffee plantation', 'Abbey Falls'],
    'Munnar': ['Munnar tea garden', 'Eravikulam National Park'],
    'Ooty': ['Ooty botanical garden', 'Nilgiri mountain railway'],
    'Wayanad': ['Edakkal Caves Wayanad', 'Wayanad wildlife'],
    'Alleppey': ['Alleppey houseboat backwaters', 'Kerala backwaters'],
    'Kaziranga': ['Kaziranga rhinoceros', 'Kaziranga national park'],
    'Majuli': ['Majuli river island', 'Majuli Assam culture'],
    'Tawang': ['Tawang Monastery', 'Tawang Arunachal'],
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
    'Ooty': ['Ooty Botanical Garden', 'Nilgiri Mountain Railway'],
    'Coimbatore': ['Marudhamalai Temple', 'Coimbatore'],
    'Kochi': ['Chinese Fishing Nets Kochi', 'Fort Kochi'],
    'Varkala': ['Varkala Cliff Beach', 'Janardhana Temple'],
    'Kumarakom': ['Kumarakom Bird Sanctuary', 'Vembanad Lake'],
    'Thekkady': ['Periyar Wildlife Sanctuary', 'Periyar Lake'],
    'Wayanad': ['Edakkal Caves', 'Chembra Peak'],
    'Alleppey': ['Alleppey Houseboat', 'Kerala Backwaters'],
    'Munnar': ['Munnar Tea Estate', 'Eravikulam National Park'],
    'Kovalam': ['Kovalam Beach', 'Lighthouse Beach'],
    'Bekal': ['Bekal Fort', 'Bekal Beach'],
    'Gokarna': ['Om Beach Gokarna', 'Mahabaleshwar Temple Gokarna'],
    'Hampi': ['Virupaksha Temple Hampi', 'Vittala Temple'],
    'Mysuru': ['Mysore Palace', 'Brindavan Gardens'],
    'Coorg': ['Abbey Falls Coorg', 'Dubare Elephant Camp'],
    'Chikmagalur': ['Hebbe Falls', 'Baba Budangiri'],
    'Jog Falls': ['Jog Falls Karnataka', 'Sharavathi River'],
    'Badami': ['Badami Cave Temples', 'Agastya Lake'],
    'Aihole': ['Durga Temple Aihole', 'Aihole Temples'],
    'Pattadakal': ['Pattadakal Temples', 'Virupaksha Temple Pattadakal'],
    'Belur': ['Chennakesava Temple Belur', 'Hoysala Architecture'],
    'Halebidu': ['Hoysaleswara Temple', 'Halebidu Sculptures'],
    'Shravanabelagola': ['Gommateshwara Statue', 'Bahubali Statue'],
    'Bangalore': ['Bangalore Palace', 'Lalbagh Botanical Garden'],
    'Pondicherry': ['Pondicherry Beach', 'Auroville Matrimandir'],
    'Auroville': ['Matrimandir Auroville', 'Auroville Community'],
    'Mahabalipuram': ['Shore Temple', 'Pancha Rathas'],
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
    'Eluru': ['Kolleru Lake', 'Eluru'],
    'Guntur': ['Kotappakonda', 'Amaravati Stupa'],
    'Ongole': ['Vodarevu Beach', 'Chennakesava Temple'],
    'Kavali': ['Udayagiri Fort', 'Kavali'],
    'Chittoor': ['Horsley Hills', 'Kaundinya Wildlife Sanctuary'],
    'Bhopal': ['Upper Lake Bhopal', 'Van Vihar National Park'],
    'Indore': ['Rajwada Palace', 'Sarafa Bazaar'],
    'Gwalior': ['Gwalior Fort', 'Jai Vilas Palace'],
    'Jabalpur': ['Marble Rocks Bhedaghat', 'Dhuandhar Falls'],
    'Ujjain': ['Mahakaleshwar Temple', 'Kumbh Mela'],
    'Rewa': ['White Tiger Safari', 'Rewa Fort'],
    'Satna': ['Maihar Temple', 'Chitrakoot'],
    'Sagar': ['Lakha Banjara Lake', 'Rahatgarh Fort'],
    'Damoh': ['Singorgarh Fort', 'Nohleshwar Temple'],
    'Chhatarpur': ['Khajuraho Temples', 'Panna National Park'],
    'Tikamgarh': ['Orchha Palace', 'Orchha Fort'],
    'Panna': ['Panna National Park', 'Ken River'],
    'Shivpuri': ['Madhav National Park', 'Chhatri'],
    'Guna': ['Guna Fort', 'Bajrangarh Fort'],
    'Ashoknagar': ['Chanderi Fort', 'Chanderi Sarees'],
    'Vidisha': ['Udayagiri Caves', 'Heliodorus Pillar'],
    'Raisen': ['Bhimbetka Rock Shelters', 'Sanchi Stupa'],
    'Sehore': ['Sehore Fort', 'Ganesh Temple'],
    'Rajgarh': ['Narsinghgarh Fort', 'Rajgarh Palace'],
    'Agar Malwa': ['Agar Fort', 'Baijnath Mahadev'],
    'Shajapur': ['Shajapur Fort', 'Maksi Jain Temple'],
    'Dewas': ['Chamunda Mata Temple', 'Kavadiya Hills'],
    'Ujjain': ['Mahakaleshwar Jyotirlinga', 'Kal Bhairav Temple'],
    'Indore': ['Rajwada Palace', 'Lal Bagh Palace'],
    'Khargone': ['Maheshwar Fort', 'Omkareshwar Temple'],
    'Barwani': ['Barwani Palace', 'Rajghat'],
    'Khandwa': ['Omkareshwar Jyotirlinga', 'Nav Chandi Devi'],
    'Burhanpur': ['Asirgarh Fort', 'Shahi Qila'],
    'Harda': ['Harda Fort', 'Narmada River'],
    'Hoshangabad': ['Pachmarhi Hill Station', 'Satpura National Park'],
    'Betul': ['Muktagiri Jain Temple', 'Satpura Range'],
    'Chhindwara': ['Patalkot Valley', 'Tamia Hills'],
    'Seoni': ['Pench National Park', 'Seoni Hills'],
    'Balaghat': ['Kanha National Park', 'Balaghat Fort'],
    'Mandla': ['Kanha Tiger Reserve', 'Mandla Fort'],
    'Dindori': ['Dindori Fort', 'Narmada River'],
    'Shahdol': ['Virateshwar Temple', 'Shahdol'],
    'Anuppur': ['Amarkantak', 'Narmada Origin'],
    'Umaria': ['Bandhavgarh National Park', 'Umaria'],
    'Katni': ['Vijayraghavgarh Fort', 'Katni'],
    'Jabalpur': ['Marble Rocks', 'Dhuandhar Falls'],
    'Narsinghpur': ['Narsinghpur Fort', 'Narmada River'],
    'Sagar': ['Rahatgarh Falls', 'Garhakota Fort'],
    'Damoh': ['Singorgarh Fort', 'Nohleshwar Temple'],
    'Chhatarpur': ['Khajuraho', 'Panna National Park'],
    'Tikamgarh': ['Orchha', 'Garhkundar Fort'],
    'Panna': ['Panna Tiger Reserve', 'Ken River'],
    'Rewa': ['White Tiger', 'Rewa Fort'],
    'Satna': ['Maihar', 'Chitrakoot'],
    'Sidhi': ['Sidhi', 'Sanjay National Park'],
    'Singrauli': ['Rihand Dam', 'Singrauli'],
    'Shahdol': ['Virateshwar', 'Shahdol'],
    'Amarkantak': ['Narmada Origin', 'Amarkantak Temple'],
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
        
        // Use thumbnail URL for download (more reliable)
        const downloadUrl = info.thumburl || info.url;
        const ext = path.extname(downloadUrl).toLowerCase() || '.jpg';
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
            photographer: artist,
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
  console.log('=== TravelMind AI - Destination Image Gallery Upgrade ===');
  console.log('Starting image sourcing from Wikimedia Commons...\n');
  
  const destinations = await getDestinations();
  console.log(`Found ${destinations.length} destinations to process`);
  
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