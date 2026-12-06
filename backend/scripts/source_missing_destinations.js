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

// Get specific destinations from database
async function getMissingDestinations() {
  const [rows] = await pool.execute(`
    SELECT d.id, d.name, d.slug, d.state_id, d.category, d.district, d.cover_image,
           s.name as state_name, s.slug as state_slug
    FROM destinations d
    JOIN states s ON s.id = d.state_id
    WHERE d.is_active = TRUE
      AND d.id IN (1,2,3,4,5,6,7,8,9,10,11,12,363)
    ORDER BY s.name, d.name
  `);
  return rows;
}

// Build search queries for a destination - enhanced for the 13 missing ones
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
  
  // Known landmark overrides for the 13 missing destinations
  const landmarkQueries = {
    'Coorg': ['Coorg coffee plantation', 'Abbey Falls Coorg', 'Coorg Karnataka landscape'],
    'Chikmagalur': ['Mullayanagiri peak', 'Hebbe Falls Chikmagalur', 'Baba Budangiri'],
    'Mysuru': ['Mysore Palace illumination', 'Chamundi Hills Mysuru', 'Brindavan Gardens'],
    'Gokarna': ['Om Beach Gokarna', 'Kudle Beach Gokarna', 'Mahabaleshwar Temple Gokarna'],
    'Wayanad': ['Edakkal Caves Wayanad', 'Wayanad wildlife sanctuary', 'Chembra Peak'],
    'Munnar': ['Munnar tea garden', 'Eravikulam National Park Munnar', 'Mattupetty Dam'],
    'Ooty': ['Ooty botanical garden', 'Nilgiri mountain railway', 'Doddabetta Peak'],
    'Goa': ['Goa beach sunset', 'Goa coastline palm trees', 'Basilica of Bom Jesus'],
    'Jaipur': ['Amber Fort Jaipur', 'Hawa Mahal Jaipur', 'City Palace Jaipur'],
    'Udaipur': ['Lake Palace Udaipur', 'Lake Pichola Udaipur', 'City Palace Udaipur'],
    'Manali': ['Solang Valley Manali', 'Rohtang Pass Manali', 'Hadimba Temple'],
    'Alleppey': ['Alleppey houseboat backwaters', 'Kerala backwaters Alleppey', 'Vembanad Lake'],
    'Dudhni Lake': ['Dudhni Lake Dadra Nagar Haveli', 'Dudhni Lake water sports', 'Daman Diu landscape']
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

  // Check if destination already has images
  const [existing] = await pool.execute('SELECT COUNT(*) as c FROM destination_images WHERE destination_id = ?', [dest.id]);
  if (existing[0].c > 0) {
    console.log(`  Already has ${existing[0].c} images, skipping`);
    return [];
  }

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
        const ext = '.jpg'; // Thumbnails are always JPEG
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
  console.log('=== TravelMind AI - Missing Destination Images Sourcing ===');
  console.log('Processing 13 destinations without gallery images...\n');
  
  const destinations = await getMissingDestinations();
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