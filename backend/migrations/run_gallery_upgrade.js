const { pool } = require('../config/database');

async function colExists(table, col) {
  const [r] = await pool.execute(
    `SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?`,
    [table, col]
  );
  return r[0].c > 0;
}
async function tableExists(t) {
  const [r] = await pool.execute(
    `SELECT COUNT(*) c FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?`,
    [t]
  );
  return r[0].c > 0;
}

async function run() {
  // Enhance destination_images table with attribution fields
  const destImgCols = [
    ['source_url', 'VARCHAR(1000)'],
    ['photographer', 'VARCHAR(255)'],
    ['license_name', 'VARCHAR(100)'],
    ['license_url', 'VARCHAR(500)'],
    ['attribution_text', 'TEXT'],
    ['date_accessed', 'DATE'],
    ['is_cover', 'BOOLEAN DEFAULT FALSE'],
    ['image_type', "ENUM('cover', 'gallery', 'attraction', 'landscape', 'cultural') DEFAULT 'gallery'"],
    ['width', 'INT'],
    ['height', 'INT'],
    ['file_size', 'INT'],
    ['mime_type', 'VARCHAR(50)'],
  ];
  for (const [c, type] of destImgCols) {
    if (!(await colExists('destination_images', c))) {
      await pool.execute(`ALTER TABLE destination_images ADD COLUMN ${c} ${type}`);
      console.log(`Added column ${c} to destination_images`);
    }
  }

  // Create package_images table
  if (!(await tableExists('package_images'))) {
    await pool.execute(`CREATE TABLE package_images (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      image_path VARCHAR(500) NOT NULL,
      image_alt VARCHAR(255),
      display_order INT DEFAULT 0,
      source_url VARCHAR(1000),
      photographer VARCHAR(255),
      license_name VARCHAR(100),
      license_url VARCHAR(500),
      attribution_text TEXT,
      date_accessed DATE,
      is_cover BOOLEAN DEFAULT FALSE,
      image_type ENUM('cover', 'gallery', 'accommodation', 'activity', 'destination', 'experience') DEFAULT 'gallery',
      width INT,
      height INT,
      file_size INT,
      mime_type VARCHAR(50),
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      INDEX idx_pkg (package_id)
    )`);
    console.log('Created package_images table');
  }

  // Add cover_image column to destinations if not exists (already in migration)
  // But also add gallery_count for quick access
  const destCols = [
    ['gallery_count', 'INT DEFAULT 0'],
  ];
  for (const [c, type] of destCols) {
    if (!(await colExists('destinations', c))) {
      await pool.execute(`ALTER TABLE destinations ADD COLUMN ${c} ${type}`);
      console.log(`Added column ${c} to destinations`);
    }
  }

  // Add gallery_count to travel_packages
  const pkgCols = [
    ['gallery_count', 'INT DEFAULT 0'],
  ];
  for (const [c, type] of pkgCols) {
    if (!(await colExists('travel_packages', c))) {
      await pool.execute(`ALTER TABLE travel_packages ADD COLUMN ${c} ${type}`);
      console.log(`Added column ${c} to travel_packages`);
    }
  }

  console.log('Gallery upgrade migration done');
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });