const { pool } = require('../config/database');
const https = require('https');
const fs = require('fs');
const path = require('path');

// Configuration
const IMAGES_BASE_DIR = path.join(__dirname, '..', 'frontend', 'images', 'packages');
const MAX_IMAGES_PER_PACKAGE = 5; // 1 cover + 4 gallery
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

// Get packages that need images
async function getPackagesNeedingImages() {
  const [rows] = await pool.execute(`
    SELECT tp.id, tp.name, tp.destination_id, tp.category,
           d.name as destination_name, d.slug as destination_slug, d.state_id,
           s.name as state_name, s.slug as state_slug
    FROM travel_packages tp
    JOIN destinations d ON d.id = tp.destination_id
    JOIN states s ON s.id = d.state_id
    WHERE tp.is_active = TRUE
      AND (tp.gallery_count IS NULL OR tp.gallery_count = 0 OR tp.gallery_count < 3)
    ORDER BY s.name, d.name, tp.name
  `);
  return rows;
}

// Get destination images for a package
async function getDestinationImages(destinationId) {
  const [rows] = await pool.execute(`
    SELECT * FROM destination_images 
    WHERE destination_id = ? 
    ORDER BY display_order
  `, [destinationId]);
  return rows;
}

// Build search queries for a package
function buildPackageQueries(pkg) {
  const queries = [];
  const pkgName = pkg.name;
  const destName = pkg.destination_name;
  const category = pkg.category;
  const stateName = pkg.state_name;

  // Use destination images as primary source - these are already downloaded
  // We'll copy them to the package folder
  
  // Activity/experience specific queries
  if (pkgName.toLowerCase().includes('adventure')) {
    queries.push(`${destName} adventure activities ${stateName}`);
    queries.push(`${destName} trekking hiking ${stateName}`);
    queries.push(`${destName} river rafting ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('heritage') || pkgName.toLowerCase().includes('cultural')) {
    queries.push(`${destName} heritage architecture ${stateName}`);
    queries.push(`${destName} temple palace ${stateName}`);
    queries.push(`${destName} cultural festival ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('beach')) {
    queries.push(`${destName} beach ${stateName}`);
    queries.push(`${destName} coastline ${stateName}`);
    queries.push(`${destName} sunset beach ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('wildlife') || pkgName.toLowerCase().includes('safari')) {
    queries.push(`${destName} wildlife ${stateName}`);
    queries.push(`${destName} national park ${stateName}`);
    queries.push(`${destName} safari ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('backwater') || pkgName.toLowerCase().includes('houseboat')) {
    queries.push(`${destName} backwaters houseboat ${stateName}`);
    queries.push(`${destName} kerala backwaters ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('hill') || pkgName.toLowerCase().includes('mountain')) {
    queries.push(`${destName} hill station ${stateName}`);
    queries.push(`${destName} mountains landscape ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('tea') || pkgName.toLowerCase().includes('coffee')) {
    queries.push(`${destName} tea plantation ${stateName}`);
    queries.push(`${destName} coffee estate ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('pilgrimage') || pkgName.toLowerCase().includes('temple')) {
    queries.push(`${destName} temple pilgrimage ${stateName}`);
    queries.push(`${destName} spiritual ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('romance') || pkgName.toLowerCase().includes('honeymoon')) {
    queries.push(`${destName} romantic ${stateName}`);
    queries.push(`${destName} sunset ${stateName}`);
  }
  if (pkgName.toLowerCase().includes('luxury') || pkgName.toLowerCase().includes('premium')) {
    queries.push(`${destName} luxury resort ${stateName}`);
    queries.push(`${destName} premium hotel ${stateName}`);
  }

  // Generic fallback queries
  queries.push(`${destName} ${stateName} travel`);
  queries.push(`${destName} tourism ${stateName}`);
  queries.push(`${category} ${stateName} India`);

  return queries;
}

// Process a single package
async function processPackage(pkg) {
  console.log(`\nProcessing package: ${pkg.name} (${pkg.destination_name})`);
  
  const pkgDir = path.join(IMAGES_BASE_DIR, pkg.state_slug, pkg.destination_slug, `package_${pkg.id}`);
  ensureDir(pkgDir);

  // First, get destination images to reuse
  const destImages = await getDestinationImages(pkg.destination_id);
  let downloaded = 0;
  const imageRecords = [];

  // Use destination images first (copy them)
  for (const destImg of destImages) {
    if (downloaded >= MAX_IMAGES_PER_PACKAGE) break;
    
    const srcPath = path.join(__dirname, '..', 'frontend', destImg.image_path);
    if (fs.existsSync(srcPath)) {
      const ext = path.extname(destImg.image_path) || '.jpg';
      const filename = `${sanitizeFilename(pkg.name)}_${downloaded + 1}${ext}`;
      const destPath = path.join(pkgDir, filename);
      const relativePath = `/images/packages/${pkg.state_slug}/${pkg.destination_slug}/package_${pkg.id}/${filename}`;
      
      try {
        fs.copyFileSync(srcPath, destPath);
        const stats = fs.statSync(destPath);
        
        const record = {
          package_id: pkg.id,
          image_path: relativePath,
          image_alt: `${pkg.name} - ${destImg.image_alt}`,
          display_order: downloaded,
          source_url: destImg.source_url,
          photographer: destImg.photographer,
          license_name: destImg.license_name,
          license_url: destImg.license_url,
          attribution_text: destImg.attribution_text,
          date_accessed: new Date().toISOString().split('T')[0],
          is_cover: downloaded === 0,
          image_type: downloaded === 0 ? 'cover' : 'destination',
          width: destImg.width,
          height: destImg.height,
          file_size: stats.size,
          mime_type: destImg.mime_type
        };
        
        imageRecords.push(record);
        downloaded++;
        console.log(`  ✓ Copied destination image as ${record.image_type}: ${filename}`);
      } catch (err) {
        console.error(`  ✗ Copy failed: ${err.message}`);
      }
    }
  }

  // If we need more images, search for activity/experience specific ones
  if (downloaded < MAX_IMAGES_PER_PACKAGE) {
    const queries = buildPackageQueries(pkg);
    
    for (const query of queries) {
      if (downloaded >= MAX_IMAGES_PER_PACKAGE) break;
      
      try {
        console.log(`  Searching: "${query}"`);
        const searchResult = await searchWikimedia(query, 5);
        const results = searchResult.query?.search || [];
        
        for (const result of results) {
          if (downloaded >= MAX_IMAGES_PER_PACKAGE) break;
          
          const fileTitle = result.title;
          const info = await getImageInfo(fileTitle);
          if (!info || !info.thumburl) continue;
          
          // Check license
          const extMeta = info.extmetadata || {};
          const license = extMeta.LicenseShortName?.value || extMeta.License?.value || '';
          const allowedLicenses = ['CC BY', 'CC BY-SA', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'Public Domain', 'CC0'];
          const isAllowed = allowedLicenses.some(l => license.includes(l));
          
          if (!isAllowed) continue;
          
          if (info.width < 800 || info.height < 600) continue;
          
          const downloadUrl = info.thumburl;
          const ext = '.jpg';
          const filename = `${sanitizeFilename(pkg.name)}_${downloaded + 1}${ext}`;
          const localPath = path.join(pkgDir, filename);
          const relativePath = `/images/packages/${pkg.state_slug}/${pkg.destination_slug}/package_${pkg.id}/${filename}`;
          
          try {
            console.log(`    Downloading: ${fileTitle} (${info.width}x${info.height}) [${license}]`);
            await downloadImage(downloadUrl, localPath);
            
            const stats = fs.statSync(localPath);
            
            const artist = extMeta.Artist?.value || 'Unknown';
            const licenseName = license;
            const licenseUrl = extMeta.LicenseUrl?.value || `https://creativecommons.org/licenses/by-sa/4.0/`;
            const commonsPage = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileTitle.replace('File:', ''))}`;
            const attributionText = `${fileTitle} by ${artist} (${licenseName})`;
            
            // Determine image type based on query
            let imageType = 'gallery';
            if (query.includes('adventure') || query.includes('trekking') || query.includes('rafting')) imageType = 'activity';
            else if (query.includes('hotel') || query.includes('resort') || query.includes('accommodation')) imageType = 'accommodation';
            else if (query.includes('experience') || query.includes('cultural') || query.includes('festival')) imageType = 'experience';
            else if (query.includes('destination') || query.includes('tourism') || query.includes('travel')) imageType = 'destination';
            
            const record = {
              package_id: pkg.id,
              image_path: relativePath,
              image_alt: `${pkg.name} - ${fileTitle.replace('File:', '').replace(/_/g, ' ')}`,
              display_order: downloaded,
              source_url: commonsPage,
              photographer: artist.substring(0, 500),
              license_name: licenseName,
              license_url: licenseUrl,
              attribution_text: attributionText,
              date_accessed: new Date().toISOString().split('T')[0],
              is_cover: downloaded === 0,
              image_type: imageType,
              width: info.width,
              height: info.height,
              file_size: stats.size,
              mime_type: info.mime
            };
            
            imageRecords.push(record);
            downloaded++;
            console.log(`    ✓ Saved as ${imageType}: ${filename}`);
            
            await new Promise(r => setTimeout(r, 300));
          } catch (err) {
            console.error(`    ✗ Download failed: ${err.message}`);
          }
        }
      } catch (err) {
        console.error(`  Search error for "${query}": ${err.message}`);
      }
    }
  }
  
  return imageRecords;
}

// Save package image records to database
async function savePackageImageRecords(records) {
  if (records.length === 0) return;
  
  for (const record of records) {
    await pool.execute(`
      INSERT INTO package_images 
      (package_id, image_path, image_alt, display_order, source_url, photographer, 
       license_name, license_url, attribution_text, date_accessed, is_cover, image_type,
       width, height, file_size, mime_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      record.package_id, record.image_path, record.image_alt, record.display_order,
      record.source_url, record.photographer, record.license_name, record.license_url,
      record.attribution_text, record.date_accessed, record.is_cover, record.image_type,
      record.width, record.height, record.file_size, record.mime_type
    ]);
  }
  
  const pkgId = records[0].package_id;
  const coverRecord = records.find(r => r.is_cover);
  await pool.execute(`
    UPDATE travel_packages 
    SET gallery_count = ?, image_url = COALESCE(?, image_url)
    WHERE id = ?
  `, [records.length, coverRecord?.image_path || null, pkgId]);
}

// Main function
async function main() {
  console.log('=== TravelMind AI - Package Image Gallery Upgrade ===');
  console.log('Starting package image sourcing...\n');
  
  const packages = await getPackagesNeedingImages();
  console.log(`Found ${packages.length} packages needing images`);
  
  let totalImages = 0;
  let processed = 0;
  let failed = 0;
  
  for (const pkg of packages) {
    try {
      const records = await processPackage(pkg);
      if (records.length > 0) {
        await savePackageImageRecords(records);
        totalImages += records.length;
        console.log(`  ✓ ${pkg.name}: ${records.length} images saved`);
      } else {
        console.log(`  ⚠ ${pkg.name}: No suitable images found`);
        failed++;
      }
      processed++;
      
      if (processed % 10 === 0) {
        console.log(`\n--- Progress: ${processed}/${packages.length} packages, ${totalImages} images ---\n`);
      }
      
      await new Promise(r => setTimeout(r, 800));
    } catch (err) {
      console.error(`  ✗ ${pkg.name}: ${err.message}`);
      failed++;
    }
  }
  
  console.log('\n=== SUMMARY ===');
  console.log(`Packages processed: ${processed}`);
  console.log(`Packages with images: ${processed - failed}`);
  console.log(`Packages failed: ${failed}`);
  console.log(`Total images downloaded: ${totalImages}`);
  console.log(`Images per package (avg): ${(totalImages / (processed - failed) || 0).toFixed(1)}`);
  
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });