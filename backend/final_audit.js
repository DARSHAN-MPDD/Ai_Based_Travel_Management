const { pool } = require('./config/database');

async function finalAudit() {
  console.log('=== FINAL COMPREHENSIVE AUDIT ===');
  console.log('');
  
  // Database counts
  const [dTotal] = await pool.execute('SELECT COUNT(*) as c FROM destinations WHERE is_active = TRUE');
  const [pTotal] = await pool.execute('SELECT COUNT(*) as c FROM travel_packages WHERE is_active = TRUE');
  const [dWithImages] = await pool.execute('SELECT COUNT(DISTINCT destination_id) as c FROM destination_images');
  const [pWithImages] = await pool.execute('SELECT COUNT(DISTINCT package_id) as c FROM package_images');
  const [diTotal] = await pool.execute('SELECT COUNT(*) as c FROM destination_images');
  const [piTotal] = await pool.execute('SELECT COUNT(*) as c FROM package_images');
  
  console.log('Destinations: ' + dTotal[0].c + ' total, ' + dWithImages[0].c + ' with images');
  console.log('Packages: ' + pTotal[0].c + ' total, ' + pWithImages[0].c + ' with images');
  console.log('Destination images: ' + diTotal[0].c);
  console.log('Package images: ' + piTotal[0].c);
  console.log('');
  
  // Missing destinations
  const [missingDests] = await pool.execute('SELECT d.id, d.name FROM destinations d LEFT JOIN destination_images di ON d.id = di.destination_id WHERE d.is_active = TRUE AND di.id IS NULL');
  console.log('Destinations without images (' + missingDests.length + '):');
  missingDests.forEach(d => console.log('  - ' + d.id + ': ' + d.name));
  console.log('');
  
  // Missing packages
  const [missingPkgs] = await pool.execute('SELECT tp.id, tp.name FROM travel_packages tp LEFT JOIN package_images pi ON tp.id = pi.package_id WHERE tp.is_active = TRUE AND pi.id IS NULL');
  console.log('Packages without images (' + missingPkgs.length + '):');
  missingPkgs.forEach(p => console.log('  - ' + p.id + ': ' + p.name));
  console.log('');
  
  // Cover images check
  const [dCovers] = await pool.execute('SELECT destination_id, COUNT(*) as c FROM destination_images WHERE is_cover = 1 GROUP BY destination_id HAVING c != 1');
  const [pCovers] = await pool.execute('SELECT package_id, COUNT(*) as c FROM package_images WHERE is_cover = 1 GROUP BY package_id HAVING c != 1');
  console.log('Destinations with != 1 cover: ' + dCovers.length);
  console.log('Packages with != 1 cover: ' + pCovers.length);
  console.log('');
  
  // gallery_count consistency
  const [dGallery] = await pool.execute('SELECT d.id, d.gallery_count, COUNT(di.id) as actual FROM destinations d LEFT JOIN destination_images di ON d.id = di.destination_id WHERE d.is_active = TRUE GROUP BY d.id HAVING d.gallery_count != actual');
  const [pGallery] = await pool.execute('SELECT tp.id, tp.gallery_count, COUNT(pi.id) as actual FROM travel_packages tp LEFT JOIN package_images pi ON tp.id = pi.package_id WHERE tp.is_active = TRUE GROUP BY tp.id HAVING tp.gallery_count != actual');
  console.log('Destinations with gallery_count mismatch: ' + dGallery.length);
  console.log('Packages with gallery_count mismatch: ' + pGallery.length);
  console.log('');
  
  // MIME types check - should all be image/*
  const [badMimeDest] = await pool.execute('SELECT COUNT(*) as c FROM destination_images WHERE mime_type NOT LIKE "image/%"');
  const [badMimePkg] = await pool.execute('SELECT COUNT(*) as c FROM package_images WHERE mime_type NOT LIKE "image/%"');
  console.log('Destination images with non-image MIME: ' + badMimeDest[0].c);
  console.log('Package images with non-image MIME: ' + badMimePkg[0].c);
  console.log('');
  
  // Attribution completeness
  const [attrDest] = await pool.execute('SELECT COUNT(*) as c FROM destination_images WHERE attribution_text IS NULL OR attribution_text = ""');
  const [attrPkg] = await pool.execute('SELECT COUNT(*) as c FROM package_images WHERE attribution_text IS NULL OR attribution_text = ""');
  console.log('Destination images missing attribution: ' + attrDest[0].c + ' / ' + diTotal[0].c);
  console.log('Package images missing attribution: ' + attrPkg[0].c + ' / ' + piTotal[0].c);
  console.log('');
  
  // Source URL completeness
  const [srcDest] = await pool.execute('SELECT COUNT(*) as c FROM destination_images WHERE source_url IS NULL OR source_url = ""');
  const [srcPkg] = await pool.execute('SELECT COUNT(*) as c FROM package_images WHERE source_url IS NULL OR source_url = ""');
  console.log('Destination images missing source_url: ' + srcDest[0].c);
  console.log('Package images missing source_url: ' + srcPkg[0].c);
  console.log('');
  
  // License completeness
  const [licDest] = await pool.execute('SELECT COUNT(*) as c FROM destination_images WHERE license_name IS NULL OR license_name = ""');
  const [licPkg] = await pool.execute('SELECT COUNT(*) as c FROM package_images WHERE license_name IS NULL OR license_name = ""');
  console.log('Destination images missing license: ' + licDest[0].c);
  console.log('Package images missing license: ' + licPkg[0].c);
  
  process.exit(0);
}
finalAudit().catch(e=>{console.error(e);process.exit(1);});