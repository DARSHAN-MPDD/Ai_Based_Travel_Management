const fs = require('fs');
const path = require('path');
const { pool } = require('./config/database');

async function getActualMimeType(filePath) {
  const fullPath = path.join(__dirname, '..', filePath);
  if (!fs.existsSync(fullPath)) return null;
  
  const buffer = fs.readFileSync(fullPath, { encoding: null });
  const sig = buffer.subarray(0, 12);
  
  if (sig[0] === 0xFF && sig[1] === 0xD8) return 'image/jpeg';
  if (sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4E && sig[3] === 0x47) return 'image/png';
  if (sig[0] === 0x52 && sig[1] === 0x49 && sig[2] === 0x46 && sig[3] === 0x46) return 'image/webp';
  if (sig[0] === 0x49 && sig[1] === 0x49 && sig[2] === 0x2A && sig[3] === 0x00) return 'image/tiff';
  if (sig[0] === 0x4D && sig[1] === 0x4D && sig[2] === 0x00 && sig[3] === 0x2A) return 'image/tiff';
  if (sig.toString('ascii', 0, 4) === '%PDF') return 'application/pdf';
  if (sig.toString('ascii', 0, 4) === '<svg') return 'image/svg+xml';
  
  return 'application/octet-stream';
}

async function fixMimeTypes() {
  console.log('=== Fixing MIME types ===');
  
  // Fix destination_images
  const [destImages] = await pool.execute('SELECT id, image_path, mime_type FROM destination_images');
  let destFixed = 0;
  for (const img of destImages) {
    const actualMime = await getActualMimeType(img.image_path);
    if (actualMime && actualMime !== img.mime_type) {
      await pool.execute('UPDATE destination_images SET mime_type = ? WHERE id = ?', [actualMime, img.id]);
      console.log('Fixed dest image ' + img.id + ': ' + img.mime_type + ' -> ' + actualMime);
      destFixed++;
    }
  }
  console.log('Fixed ' + destFixed + ' destination image MIME types');
  
  // Fix package_images
  const [pkgImages] = await pool.execute('SELECT id, image_path, mime_type FROM package_images');
  let pkgFixed = 0;
  for (const img of pkgImages) {
    const actualMime = await getActualMimeType(img.image_path);
    if (actualMime && actualMime !== img.mime_type) {
      await pool.execute('UPDATE package_images SET mime_type = ? WHERE id = ?', [actualMime, img.id]);
      console.log('Fixed pkg image ' + img.id + ': ' + img.mime_type + ' -> ' + actualMime);
      pkgFixed++;
    }
  }
  console.log('Fixed ' + pkgFixed + ' package image MIME types');
}

async function fixDuplicateCovers() {
  console.log('\n=== Fixing duplicate covers ===');
  
  // Fix destination_images duplicate covers
  const [dCovers] = await pool.execute('SELECT destination_id, COUNT(*) as c FROM destination_images WHERE is_cover = 1 GROUP BY destination_id HAVING c > 1');
  let dFixed = 0;
  for (const dc of dCovers) {
    const [imgs] = await pool.execute('SELECT id FROM destination_images WHERE destination_id = ? AND is_cover = 1 ORDER BY id ASC', [dc.destination_id]);
    // Keep the first one (lowest id), unset the rest
    for (let i = 1; i < imgs.length; i++) {
      await pool.execute('UPDATE destination_images SET is_cover = 0 WHERE id = ?', [imgs[i].id]);
      console.log('Unset cover for dest image ' + imgs[i].id + ' (destination ' + dc.destination_id + ')');
      dFixed++;
    }
  }
  console.log('Fixed ' + dFixed + ' duplicate destination covers');
  
  // Fix package_images duplicate covers
  const [pCovers] = await pool.execute('SELECT package_id, COUNT(*) as c FROM package_images WHERE is_cover = 1 GROUP BY package_id HAVING c > 1');
  let pFixed = 0;
  for (const pc of pCovers) {
    const [imgs] = await pool.execute('SELECT id FROM package_images WHERE package_id = ? AND is_cover = 1 ORDER BY id ASC', [pc.package_id]);
    for (let i = 1; i < imgs.length; i++) {
      await pool.execute('UPDATE package_images SET is_cover = 0 WHERE id = ?', [imgs[i].id]);
      console.log('Unset cover for pkg image ' + imgs[i].id + ' (package ' + pc.package_id + ')');
      pFixed++;
    }
  }
  console.log('Fixed ' + pFixed + ' duplicate package covers');
}

async function fixGalleryCounts() {
  console.log('\n=== Fixing gallery_count ===');
  
  // Fix destinations
  const [dests] = await pool.execute('SELECT id FROM destinations WHERE is_active = TRUE');
  let dFixed = 0;
  for (const d of dests) {
    const [count] = await pool.execute('SELECT COUNT(*) as c FROM destination_images WHERE destination_id = ?', [d.id]);
    await pool.execute('UPDATE destinations SET gallery_count = ? WHERE id = ?', [count[0].c, d.id]);
    if (count[0].c > 0) dFixed++;
  }
  console.log('Updated gallery_count for ' + dFixed + ' destinations');
  
  // Fix packages
  const [pkgs] = await pool.execute('SELECT id FROM travel_packages WHERE is_active = TRUE');
  let pFixed = 0;
  for (const p of pkgs) {
    const [count] = await pool.execute('SELECT COUNT(*) as c FROM package_images WHERE package_id = ?', [p.id]);
    await pool.execute('UPDATE travel_packages SET gallery_count = ? WHERE id = ?', [count[0].c, p.id]);
    if (count[0].c > 0) pFixed++;
  }
  console.log('Updated gallery_count for ' + pFixed + ' packages');
}

async function removeDuplicateImages() {
  console.log('\n=== Removing duplicate images (same path for same entity) ===');
  
  // For destinations: find images with same destination_id and image_path, keep lowest id
  const [dDupes] = await pool.execute(`
    SELECT di1.id FROM destination_images di1
    JOIN destination_images di2 ON di1.destination_id = di2.destination_id AND di1.image_path = di2.image_path
    WHERE di1.id > di2.id
  `);
  let dRemoved = 0;
  for (const dup of dDupes) {
    await pool.execute('DELETE FROM destination_images WHERE id = ?', [dup.id]);
    console.log('Removed duplicate dest image ' + dup.id);
    dRemoved++;
  }
  console.log('Removed ' + dRemoved + ' duplicate destination images');
  
  // For packages
  const [pDupes] = await pool.execute(`
    SELECT pi1.id FROM package_images pi1
    JOIN package_images pi2 ON pi1.package_id = pi2.package_id AND pi1.image_path = pi2.image_path
    WHERE pi1.id > pi2.id
  `);
  let pRemoved = 0;
  for (const dup of pDupes) {
    await pool.execute('DELETE FROM package_images WHERE id = ?', [dup.id]);
    console.log('Removed duplicate pkg image ' + dup.id);
    pRemoved++;
  }
  console.log('Removed ' + pRemoved + ' duplicate package images');
}

async function main() {
  await fixMimeTypes();
  await fixDuplicateCovers();
  await removeDuplicateImages();
  await fixGalleryCounts();
  console.log('\n=== All fixes completed ===');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });