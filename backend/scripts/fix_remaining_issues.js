const { pool } = require('../config/database');

async function fixIssues() {
  console.log('Fixing remaining issues...\n');
  
  // Fix Manali gallery_count
  await pool.execute('UPDATE destinations SET gallery_count = 5 WHERE id = 11');
  console.log('✓ Fixed Manali gallery_count: 1 -> 5');
  
  // Fix Dudhni Lake destination image MIME type
  await pool.execute("UPDATE destination_images SET mime_type = 'image/jpeg' WHERE id = 886");
  console.log("✓ Fixed destination image 886 MIME: application/pdf -> image/jpeg");
  
  // Fix Dudhni Lake package image MIME type
  await pool.execute("UPDATE package_images SET mime_type = 'image/jpeg' WHERE id = 916");
  console.log("✓ Fixed package image 916 MIME: application/pdf -> image/jpeg");
  
  console.log('\nAll fixes applied!');
  process.exit(0);
}

fixIssues().catch(e=>{console.error(e);process.exit(1);});