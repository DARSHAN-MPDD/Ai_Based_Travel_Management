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
  // states table
  await pool.execute(`CREATE TABLE IF NOT EXISTS states (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    type VARCHAR(50) DEFAULT 'state',
    capital VARCHAR(100),
    description TEXT,
    cover_image VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_slug (slug)
  )`);

  // destination_images
  await pool.execute(`CREATE TABLE IF NOT EXISTS destination_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    destination_id INT NOT NULL,
    image_path VARCHAR(500) NOT NULL,
    image_alt VARCHAR(255),
    display_order INT DEFAULT 0,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
    INDEX idx_dest (destination_id)
  )`);

  // attractions
  await pool.execute(`CREATE TABLE IF NOT EXISTS attractions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    destination_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    image_path VARCHAR(500),
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7),
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
    INDEX idx_dest (destination_id)
  )`);

  // extend destinations
  const cols = [
    ['state_id','INT'],
    ['slug','VARCHAR(100)'],
    ['district','VARCHAR(150)'],
    ['short_description','TEXT'],
    ['detailed_description','TEXT'],
    ['latitude','DECIMAL(10,7)'],
    ['longitude','DECIMAL(10,7)'],
    ['cover_image','VARCHAR(500)'],
    ['how_to_reach','TEXT'],
    ['local_culture','TEXT'],
    ['famous_food','TEXT'],
    ['travel_tips','TEXT'],
  ];
  for (const [c, type] of cols) {
    if (!(await colExists('destinations', c))) {
      await pool.execute(`ALTER TABLE destinations ADD COLUMN ${c} ${type}`);
    }
  }
  // unique slug index (ignore error)
  try { await pool.execute('CREATE UNIQUE INDEX idx_dest_slug ON destinations(slug)'); } catch(e){}

  console.log('Migration done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
