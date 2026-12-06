const fs = require('fs');
const path = require('path');
const { pool } = require('./config/database');

async function checkFiles() {
  // Check destination images
  const [destImages] = await pool.execute('SELECT id, destination_id, image_path, mime_type FROM destination_images');
  console.log('Checking ' + destImages.length + ' destination images...');
  
  let missing = 0, wrongExt = 0;
  for (const img of destImages) {
    const fullPath = path.join(__dirname, '..', img.image_path);
    if (!fs.existsSync(fullPath)) {
      console.log('MISSING: id=' + img.id + ', path=' + img.image_path);
      missing++;
    } else {
      // Check file signature
      const buffer = fs.readFileSync(fullPath, { encoding: null });
      const sig = buffer.subarray(0, 12);
      let actualType = 'unknown';
      if (sig[0] === 0xFF && sig[1] === 0xD8) actualType = 'jpeg';
      else if (sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4E && sig[3] === 0x47) actualType = 'png';
      else if (sig[0] === 0x52 && sig[1] === 0x49 && sig[2] === 0x46 && sig[3] === 0x46) actualType = 'webp';
      else if (sig[0] === 0x49 && sig[1] === 0x49 && sig[2] === 0x2A && sig[3] === 0x00) actualType = 'tiff';
      else if (sig[0] === 0x4D && sig[1] === 0x4D && sig[2] === 0x00 && sig[3] === 0x2A) actualType = 'tiff';
      else if (sig.toString('ascii', 0, 4) === '%PDF') actualType = 'pdf';
      else if (sig.toString('ascii', 0, 4) === '<svg') actualType = 'svg';
      
      const ext = path.extname(img.image_path).toLowerCase();
      const expectedMime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.tiff': 'image/tiff', '.tif': 'image/tiff' }[ext];
      
      if (actualType !== 'unknown' && expectedMime && !img.mime_type.includes(actualType)) {
        console.log('MISMATCH: id=' + img.id + ', path=' + img.image_path + ', stored_mime=' + img.mime_type + ', actual=' + actualType);
        wrongExt++;
      }
    }
  }
  console.log('Destination images: missing=' + missing + ', mime_mismatch=' + wrongExt);
  
  // Check package images
  const [pkgImages] = await pool.execute('SELECT id, package_id, image_path, mime_type FROM package_images');
  console.log('Checking ' + pkgImages.length + ' package images...');
  
  missing = 0; wrongExt = 0;
  for (const img of pkgImages) {
    const fullPath = path.join(__dirname, '..', img.image_path);
    if (!fs.existsSync(fullPath)) {
      console.log('MISSING: id=' + img.id + ', path=' + img.image_path);
      missing++;
    } else {
      const buffer = fs.readFileSync(fullPath, { encoding: null });
      const sig = buffer.subarray(0, 12);
      let actualType = 'unknown';
      if (sig[0] === 0xFF && sig[1] === 0xD8) actualType = 'jpeg';
      else if (sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4E && sig[3] === 0x47) actualType = 'png';
      else if (sig[0] === 0x52 && sig[1] === 0x49 && sig[2] === 0x46 && sig[3] === 0x46) actualType = 'webp';
      else if (sig[0] === 0x49 && sig[1] === 0x49 && sig[2] === 0x2A && sig[3] === 0x00) actualType = 'tiff';
      else if (sig[0] === 0x4D && sig[1] === 0x4D && sig[2] === 0x00 && sig[3] === 0x2A) actualType = 'tiff';
      else if (sig.toString('ascii', 0, 4) === '%PDF') actualType = 'pdf';
      else if (sig.toString('ascii', 0, 4) === '<svg') actualType = 'svg';
      
      const ext = path.extname(img.image_path).toLowerCase();
      const expectedMime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.tiff': 'image/tiff', '.tif': 'image/tiff' }[ext];
      
      if (actualType !== 'unknown' && expectedMime && !img.mime_type.includes(actualType)) {
        console.log('MISMATCH: id=' + img.id + ', path=' + img.image_path + ', stored_mime=' + img.mime_type + ', actual=' + actualType);
        wrongExt++;
      }
    }
  }
  console.log('Package images: missing=' + missing + ', mime_mismatch=' + wrongExt);
  
  process.exit(0);
}
checkFiles().catch(e=>{console.error(e);process.exit(1);});