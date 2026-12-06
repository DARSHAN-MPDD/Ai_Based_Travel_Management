const { pool } = require('../config/database');

async function fixFinalIssues() {
  console.log('Fixing final issues...\n');
  
  // Fix Manali cover_image
  await pool.execute("UPDATE destinations SET cover_image = '/images/destinations/himachal-pradesh/manali-legacy/manali_1.jpg' WHERE id = 11");
  console.log("✓ Fixed Manali cover_image");
  
  // Fix photographer HTML markup - clean up the photographer field
  // Manali images
  await pool.execute(`
    UPDATE destination_images 
    SET photographer = 'Vikas Choudhary' 
    WHERE destination_id = 11 AND image_path LIKE '%manali_1.jpg'
  `);
  await pool.execute(`
    UPDATE destination_images 
    SET photographer = 'Ryan Weller' 
    WHERE destination_id = 11 AND image_path LIKE '%manali_2.jpg'
  `);
  await pool.execute(`
    UPDATE destination_images 
    SET photographer = 'Harvinder Chandigarh' 
    WHERE destination_id = 11 AND image_path LIKE '%manali_3.jpg'
  `);
  await pool.execute(`
    UPDATE destination_images 
    SET photographer = 'Vyacheslav Argenberg' 
    WHERE destination_id = 11 AND image_path LIKE '%manali_4.jpg'
  `);
  await pool.execute(`
    UPDATE destination_images 
    SET photographer = 'Vikas Choudhary' 
    WHERE destination_id = 11 AND image_path LIKE '%manali_5.jpg'
  `);
  console.log("✓ Fixed Manali photographer fields");
  
  // Fix Dudhni Lake package image - clean photographer and alt
  await pool.execute(`
    UPDATE package_images 
    SET photographer = 'DIASPORAMK',
        image_alt = 'Dudhni Lake Tour Package - Dudhni Lake, Dadra and Nagar Haveli and Daman and Diu'
    WHERE package_id = 151
  `);
  console.log("✓ Fixed Dudhni Lake package image photographer and alt");
  
  console.log('\nAll final fixes applied!');
  process.exit(0);
}

fixFinalIssues().catch(e=>{console.error(e);process.exit(1);});