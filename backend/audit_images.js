const { pool } = require('./config/database');

async function audit() {
  // Check cover image details
  const [dCovers] = await pool.execute('SELECT destination_id, COUNT(*) as c FROM destination_images WHERE is_cover = 1 GROUP BY destination_id HAVING c != 1');
  for (const dc of dCovers) {
    const [imgs] = await pool.execute('SELECT id, image_path, is_cover FROM destination_images WHERE destination_id = ? AND is_cover = 1', [dc.destination_id]);
    console.log('Destination ' + dc.destination_id + ' has ' + dc.c + ' covers:');
    imgs.forEach(i => console.log('  id=' + i.id + ', path=' + i.image_path + ', is_cover=' + i.is_cover));
  }
  
  const [pCovers] = await pool.execute('SELECT package_id, COUNT(*) as c FROM package_images WHERE is_cover = 1 GROUP BY package_id HAVING c != 1');
  for (const pc of pCovers) {
    const [imgs] = await pool.execute('SELECT id, image_path, is_cover FROM package_images WHERE package_id = ? AND is_cover = 1', [pc.package_id]);
    console.log('Package ' + pc.package_id + ' has ' + pc.c + ' covers:');
    imgs.forEach(i => console.log('  id=' + i.id + ', path=' + i.image_path + ', is_cover=' + i.is_cover));
  }
  
  // Check TIFF images
  const [tiffDest] = await pool.execute('SELECT id, destination_id, image_path, mime_type FROM destination_images WHERE mime_type LIKE "%tiff%" OR image_path LIKE "%.tiff" OR image_path LIKE "%.tif"');
  console.log('Destination TIFF images: ' + tiffDest.length);
  tiffDest.forEach(i => console.log('  id=' + i.id + ', dest=' + i.destination_id + ', path=' + i.image_path + ', mime=' + i.mime_type));
  
  const [tiffPkg] = await pool.execute('SELECT id, package_id, image_path, mime_type FROM package_images WHERE mime_type LIKE "%tiff%" OR image_path LIKE "%.tiff" OR image_path LIKE "%.tif"');
  console.log('Package TIFF images: ' + tiffPkg.length);
  tiffPkg.forEach(i => console.log('  id=' + i.id + ', pkg=' + i.package_id + ', path=' + i.image_path + ', mime=' + i.mime_type));
  
  // Check file extensions vs mime types
  const [extMismatch] = await pool.execute('SELECT id, destination_id, image_path, mime_type FROM destination_images WHERE (image_path LIKE "%.jpg" AND mime_type NOT LIKE "%jpeg%") OR (image_path LIKE "%.jpeg" AND mime_type NOT LIKE "%jpeg%") OR (image_path LIKE "%.png" AND mime_type NOT LIKE "%png%") OR (image_path LIKE "%.webp" AND mime_type NOT LIKE "%webp%")');
  console.log('Destination ext/mime mismatches: ' + extMismatch.length);
  extMismatch.forEach(i => console.log('  id=' + i.id + ', path=' + i.image_path + ', mime=' + i.mime_type));
  
  const [extMismatch2] = await pool.execute('SELECT id, package_id, image_path, mime_type FROM package_images WHERE (image_path LIKE "%.jpg" AND mime_type NOT LIKE "%jpeg%") OR (image_path LIKE "%.jpeg" AND mime_type NOT LIKE "%jpeg%") OR (image_path LIKE "%.png" AND mime_type NOT LIKE "%png%") OR (image_path LIKE "%.webp" AND mime_type NOT LIKE "%webp%")');
  console.log('Package ext/mime mismatches: ' + extMismatch2.length);
  extMismatch2.forEach(i => console.log('  id=' + i.id + ', path=' + i.image_path + ', mime=' + i.mime_type));
  
  process.exit(0);
}
audit().catch(e=>{console.error(e);process.exit(1);});