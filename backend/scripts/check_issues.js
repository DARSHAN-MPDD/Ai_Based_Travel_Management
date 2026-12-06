const { pool } = require('../config/database');

async function check() {
  const [dGallery] = await pool.execute(`
    SELECT d.id, d.name, d.gallery_count, COUNT(di.id) as actual 
    FROM destinations d 
    LEFT JOIN destination_images di ON d.id = di.destination_id 
    WHERE d.is_active = TRUE 
    GROUP BY d.id 
    HAVING d.gallery_count != actual
  `);
  console.log('Destinations with gallery_count mismatch:');
  dGallery.forEach(d => console.log('  ID=' + d.id + ', Name=' + d.name + ', gallery_count=' + d.gallery_count + ', actual=' + d.actual));
  
  const [badMimeDest] = await pool.execute("SELECT id, destination_id, image_path, mime_type FROM destination_images WHERE mime_type NOT LIKE 'image/%'");
  console.log('\nDestination images with non-image MIME:');
  badMimeDest.forEach(d => console.log('  ID=' + d.id + ', dest=' + d.destination_id + ', path=' + d.image_path + ', mime=' + d.mime_type));
  
  const [badMimePkg] = await pool.execute("SELECT id, package_id, image_path, mime_type FROM package_images WHERE mime_type NOT LIKE 'image/%'");
  console.log('\nPackage images with non-image MIME:');
  badMimePkg.forEach(p => console.log('  ID=' + p.id + ', pkg=' + p.package_id + ', path=' + p.image_path + ', mime=' + p.mime_type));
  
  process.exit(0);
}

check().catch(e=>{console.error(e);process.exit(1);});