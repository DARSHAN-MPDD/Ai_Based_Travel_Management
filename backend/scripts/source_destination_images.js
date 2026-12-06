const { pool } = require('../config/database');
const https = require('https');
const fs = require('fs');
const path = require('path');

// Configuration
const IMAGES_BASE_DIR = path.join(__dirname, '..', 'frontend', 'images', 'destinations');
const MAX_IMAGES_PER_DESTINATION = 6; // 1 cover + 5 gallery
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
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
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
async function searchWikimedia(query, limit = 10) {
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

// Get image info (URL, license, author, etc.)
async function getImageInfo(fileTitle) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: fileTitle,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata|sha1',
    iiurlwidth: 1920,
    iiurlheight: 1080
  });
  const url = `${WIKIMEDIA_API}?${params}`;
  const data = await httpRequest(url);
  const pages = data.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  return page.imageinfo?.[0] || null;
}

// Download image file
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

// Get destinations from database
async function getDestinations() {
  const [rows] = await pool.execute(`
    SELECT d.id, d.name, d.slug, d.state_id, d.category, d.district,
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
  
  // Famous landmarks/attractions based on known destinations
  const landmarkQueries = {
    'Taj Mahal': ['Taj Mahal Agra', 'Taj Mahal sunrise'],
    'Golden Temple': ['Golden Temple Amritsar', 'Harmandir Sahib'],
    'Goa': ['Goa beach', 'Goa coastline'],
    'Kerala': ['Kerala backwaters', 'Kerala houseboat'],
    'Rajasthan': ['Rajasthan fort', 'Rajasthan palace'],
    'Himachal': ['Himachal mountains', 'Himalayas Himachal'],
    'Ladakh': ['Ladakh landscape', 'Pangong Lake'],
    'Kashmir': ['Kashmir valley', 'Dal Lake Srinagar'],
    'Andaman': ['Andaman beach', 'Havelock Island'],
    'Lakshadweep': ['Lakshadweep island', 'Kadmat beach'],
    'Coorg': ['Coorg coffee plantation', 'Coorg hills'],
    'Munnar': ['Munnar tea garden', 'Munnar hills'],
    'Ooty': ['Ooty hill station', 'Nilgiri mountains'],
    'Wayanad': ['Wayanad wildlife', 'Wayanad hills'],
    'Alleppey': ['Alleppey backwaters', 'Kerala houseboat'],
    'Kaziranga': ['Kaziranga rhino', 'Kaziranga national park'],
    'Majuli': ['Majuli island', 'Majuli Assam'],
    'Tawang': ['Tawang monastery', 'Tawang Arunachal'],
    'Ziro': ['Ziro valley', 'Apatani tribe'],
    'Gandikota': ['Gandikota canyon', 'Pennar river gorge'],
    'Araku': ['Araku valley', 'Araku hills'],
    'Hampi': ['Hampi ruins', 'Vijayanagara temples'],
    'Mysuru': ['Mysore Palace', 'Mysuru palace'],
    'Gokarna': ['Gokarna beach', 'Om beach'],
    'Chikmagalur': ['Chikmagalur coffee', 'Mullayanagiri peak'],
    'Manali': ['Manali valley', 'Rohtang Pass'],
    'Shimla': ['Shimla mall road', 'Shimla colonial'],
    'Dharamshala': ['Dharamshala monastery', 'McLeod Ganj'],
    'Dalhousie': ['Dalhousie hills', 'Kalatop sanctuary'],
    'Kullu': ['Kullu valley', 'Great Himalayan National Park'],
    'Mussoorie': ['Mussoorie hills', 'Kempty Falls'],
    'Nainital': ['Nainital lake', 'Naini Lake'],
    'Rishikesh': ['Rishikesh Ganges', 'Lakshman Jhula'],
    'Haridwar': ['Haridwar Ganga', 'Har ki Pauri'],
    'Varanasi': ['Varanasi ghats', 'Kashi Vishwanath'],
    'Prayagraj': ['Triveni Sangam', 'Allahabad fort'],
    'Agra': ['Agra fort', 'Fatehpur Sikri'],
    'Jaipur': ['Jaipur palace', 'Amber Fort'],
    'Udaipur': ['Udaipur lake palace', 'Lake Pichola'],
    'Jodhpur': ['Mehrangarh Fort', 'Blue City Jodhpur'],
    'Jaisalmer': ['Jaisalmer fort', 'Sam Sand Dunes'],
    'Pushkar': ['Pushkar lake', 'Brahma Temple'],
    'Rann of Kutch': ['Rann of Kutch', 'White Desert'],
    'Gir': ['Gir lion', 'Asiatic lion'],
    'Somnath': ['Somnath temple', 'Somnath Gujarat'],
    'Dwarka': ['Dwarka temple', 'Dwarkadhish'],
    'Khajuraho': ['Khajuraho temples', 'Khajuraho sculptures'],
    'Orchha': ['Orchha palace', 'Orchha fort'],
    'Bandhavgarh': ['Bandhavgarh tiger', 'Bandhavgarh national park'],
    'Pachmarhi': ['Pachmarhi hills', 'Satpura range'],
    'Ujjain': ['Mahakaleshwar temple', 'Ujjain Kumbh'],
    'Ajanta Ellora': ['Ajanta caves', 'Ellora caves'],
    'Lonavala': ['Lonavala hills', 'Bhushi Dam'],
    'Mahabaleshwar': ['Mahabaleshwar strawberry', 'Pratapgad fort'],
    'Mumbai': ['Gateway of India', 'Marine Drive Mumbai'],
    'Pune': ['Shaniwar Wada', 'Sinhagad fort'],
    'Hyderabad': ['Charminar', 'Golconda Fort'],
    'Warangal': ['Warangal fort', 'Thousand Pillar Temple'],
    'Nagarjuna Sagar': ['Nagarjuna Sagar dam', 'Ethipothala Falls'],
    'Ramoji Film City': ['Ramoji Film City', 'Film City Hyderabad'],
    'Bhadrachalam': ['Bhadrachalam temple', 'Godavari river'],
    'Chennai': ['Marina Beach Chennai', 'Kapaleeshwarar Temple'],
    'Madurai': ['Meenakshi Temple', 'Madurai gopuram'],
    'Mahabalipuram': ['Shore Temple', 'Mahabalipuram sculptures'],
    'Kodaikanal': ['Kodaikanal lake', 'Kodaikanal hills'],
    'Ooty': ['Ooty botanical garden', 'Nilgiri toy train'],
    'Coimbatore': ['Marudhamalai Temple', 'Coimbatore'],
    'Kochi': ['Chinese fishing nets Kochi', 'Fort Kochi'],
    'Varkala': ['Varkala cliff beach', 'Varkala temple'],
    'Kumarakom': ['Kumarakom bird sanctuary', 'Vembanad Lake'],
    'Thekkady': ['Periyar wildlife', 'Periyar tiger reserve'],
    'Wayanad': ['Wayanad caves', 'Edakkal Caves'],
    'Alleppey': ['Alleppey houseboat', 'Kerala backwaters'],
    'Munnar': ['Munnar tea estate', 'Eravikulam National Park'],
    'Kovalam': ['Kovalam beach', 'Lighthouse Beach'],
    'Bekal': ['Bekal Fort', 'Bekal beach'],
    'Gokarna': ['Gokarna Om beach', 'Kudle beach'],
    'Hampi': ['Hampi Virupaksha', 'Vittala Temple'],
    'Mysuru': ['Mysore Palace', 'Chamundi Hills'],
    'Coorg': ['Coorg Abbey Falls', 'Dubare Elephant Camp'],
    'Chikmagalur': ['Hebbe Falls', 'Baba Budangiri'],
    'Jog Falls': ['Jog Falls', 'Sharavathi river'],
    'Badami': ['Badami caves', 'Badami temples'],
    'Aihole': ['Aihole temples', 'Durga Temple Aihole'],
    'Pattadakal': ['Pattadakal temples', 'UNESCO Pattadakal'],
    'Belur': ['Chennakesava Temple Belur', 'Hoysala architecture'],
    'Halebidu': ['Hoysaleswara Temple', 'Halebidu sculptures'],
    'Shravanabelagola': ['Gommateshwara statue', 'Bahubali statue'],
    'Bangalore': ['Bangalore palace', 'Lalbagh garden'],
    'Pondicherry': ['Pondicherry beach', 'Auroville Matrimandir'],
    'Auroville': ['Matrimandir Auroville', 'Auroville community'],
    'Mahabalipuram': ['Mahabalipuram shore temple', 'Arjuna Penance'],
    'Kanchipuram': ['Kanchipuram temples', 'Silk sarees'],
    'Vellore': ['Vellore fort', 'Golden Temple Vellore'],
    'Tirupati': ['Tirupati Balaji', 'Venkateswara Temple'],
    'Vijayawada': ['Kanaka Durga Temple', 'Prakasam Barrage'],
    'Visakhapatnam': ['Visakhapatnam beach', 'Araku Valley'],
    'Araku': ['Araku valley train', 'Borra Caves'],
    'Tirupati': ['Tirumala temple', 'Venkateswara'],
    'Gandikota': ['Gandikota gorge', 'Pennar river'],
    'Srisailam': ['Srisailam temple', 'Srisailam dam'],
    'Amaravati': ['Amaravati stupa', 'Amaravati capital'],
    'Kurnool': ['Kurnool caves', 'Belum Caves'],
    'Anantapur': ['Lepakshi temple', 'Veerabhadra Temple'],
    'Kadapa': ['Gandikota canyon', 'Kadapa'],
    'Nellore': ['Nellore beach', 'Pulicat Lake'],
    'Kakinada': ['Kakinada port', 'Coringa Wildlife'],
    'Rajahmundry': ['Godavari bridge', 'Dowleswaram Barrage'],
    'Eluru': ['Eluru', 'Kolleru Lake'],
    'Guntur': ['Amaravati stupa', 'Kotappakonda'],
    'Ongole': ['Ongole', 'Vodarevu Beach'],
    'Kavali': ['Kavali', 'Udayagiri Fort'],
    'Chittoor': ['Horsley Hills', 'Kaundinya Wildlife'],
    'Anantapur': ['Lepakshi', 'Thimmamma Marrimanu'],
    'Kurnool': ['Belum Caves', 'Oravakallu Rock Garden'],
    'Kadapa': ['Gandikota', 'Sidhout Fort'],
    'Nellore': ['Pulicat Lake', 'Nelapattu Bird Sanctuary'],
    'Kakinada': ['Coringa Mangroves', 'Hope Island'],
    'Rajahmundry': ['Godavari', 'Papi Hills'],
    'Eluru': ['Kolleru Lake', 'Eluru'],
    'Guntur': ['Kotappakonda', 'Amaravati'],
    'Ongole': ['Vodarevu', 'Chennakesava Temple'],
    'Kavali': ['Udayagiri Fort', 'Kavali'],
    'Chittoor': ['Horsley Hills', 'Kaundinya'],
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
        
        // Check license - only use freely licensed images
        const extMeta = info.extmetadata || {};
        const license = extMeta.LicenseShortName?.value || extMeta.License?.value || '';
        const allowedLicenses = ['CC BY', 'CC BY-SA', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'Public Domain', 'CC0'];
        const isAllowed = allowedLicenses.some(l => license.includes(l));
        
        if (!isAllowed) {
          console.log(`    Skipping ${fileTitle}: License "${license}" not allowed`);
          continue;
        }
        
        // Check if image is suitable (minimum size)
        if (info.width < 800 || info.height < 600) {
          console.log(`    Skipping ${fileTitle}: Too small (${info.width}x${info.height})`);
          continue;
        }
        
        // Download image
        const ext = path.extname(info.url).toLowerCase() || '.jpg';
        const filename = `${sanitizeFilename(dest.name)}_${downloaded + 1}${ext}`;
        const localPath = path.join(destDir, filename);
        const relativePath = `/images/destinations/${dest.state_slug}/${dest.slug}/${filename}`;
        
        try {
          console.log(`    Downloading: ${fileTitle} (${info.width}x${info.height})`);
          await downloadImage(info.url, localPath);
          
          // Get file stats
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
          
          // Rate limiting
          await new Promise(r => setTimeout(r, 500));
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
  
  // Update destination gallery_count and cover_image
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
      
      // Progress report every 10 destinations
      if (processed % 10 === 0) {
        console.log(`\n--- Progress: ${processed}/${destinations.length} destinations, ${totalImages} images ---\n`);
      }
      
      // Batch delay
      await new Promise(r => setTimeout(r, 1000));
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