const { pool } = require('../config/database');

async function run() {
  try {
    // 1. Create states table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS states (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(100) NOT NULL UNIQUE,
        type ENUM('state','union territory') DEFAULT 'state',
        capital VARCHAR(100),
        description TEXT,
        cover_image VARCHAR(500),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_slug (slug),
        INDEX idx_active (is_active)
      )
    `);
    console.log('states table ready');

    // 2. Alter destinations - add state-based columns
    const addCol = (col, def) => {
      return pool.execute(
        `ALTER TABLE destinations ADD COLUMN IF NOT EXISTS ${col} ${def}`
      ).catch(() => {});
    };

    await addCol('state_id', 'INT');
    await addCol('slug', 'VARCHAR(100)');
    await addCol('short_description', 'VARCHAR(500)');
    await addCol('district', 'VARCHAR(150)');
    await addCol('latitude', 'DECIMAL(10,7)');
    await addCol('longitude', 'DECIMAL(10,7)');
    await addCol('cover_image', 'VARCHAR(500)');
    await addCol('best_time', 'VARCHAR(100)');
    await addCol('how_to_reach', 'TEXT');
    await addCol('local_culture', 'TEXT');
    await addCol('famous_food', 'TEXT');
    await addCol('travel_tips', 'TEXT');
    await addCol('detailed_description', 'TEXT');
    console.log('destinations columns added');

    await pool.execute('CREATE INDEX IF NOT EXISTS idx_dest_state ON destinations(state_id)');
    await pool.execute('CREATE INDEX IF NOT EXISTS idx_dest_slug ON destinations(slug)');

    // 3. Create destination_images table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS destination_images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        destination_id INT NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        is_cover BOOLEAN DEFAULT FALSE,
        display_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
        INDEX idx_dest_img (destination_id)
      )
    `);
    console.log('destination_images table ready');

    // 4. Create attractions table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS attractions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        destination_id INT NOT NULL,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        image_url VARCHAR(500),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
        INDEX idx_attraction_dest (destination_id)
      )
    `);
    console.log('attractions table ready');

    // 5. Update existing 12 destinations with state info + slugs
    const stateMap = {
      'Karnataka': 'karnataka',
      'Kerala': 'kerala',
      'Tamil Nadu': 'tamil-nadu',
      'Goa': 'goa',
      'Rajasthan': 'rajasthan',
      'Himachal Pradesh': 'himachal-pradesh'
    };

    for (const [stateName, slug] of Object.entries(stateMap)) {
      const [existing] = await pool.execute('SELECT id FROM states WHERE slug=?', [slug]);
      let stateId;
      if (existing.length) {
        stateId = existing[0].id;
      } else {
        const [res] = await pool.execute(
          'INSERT INTO states (name,slug,type,description,cover_image) VALUES (?,?,?,?,?)',
          [stateName, slug, 'state', '', '/images/states/' + slug + '.jpg']
        );
        stateId = res.insertId;
      }
      const [dests] = await pool.execute(
        'SELECT id FROM destinations WHERE location=? AND state_id IS NULL',
        [stateName]
      );
      for (const d of dests) {
        const destSlug = slug + '-' + d.id;
        await pool.execute(
          'UPDATE destinations SET state_id=?, slug=? WHERE id=?',
          [stateId, destSlug, d.id]
        );
      }
    }

    console.log('Existing destinations linked to states');
    console.log('Migration complete');
  } catch (e) {
    console.error('Migration error:', e.message);
    throw e;
  } finally {
    pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
