const { pool } = require('./config/database');

async function run() {
  const c = await pool.getConnection();
  try {
    // Get first 10 active packages with their IDs
    const [pkgs] = await c.execute(`
      SELECT tp.id, tp.name, tp.destination_id, tp.duration_days, tp.price_per_person,
             tp.base_price_per_person, tp.pricing_verified, tp.category,
             d.name as destination_name, d.location as destination_location
      FROM travel_packages tp
      JOIN destinations d ON tp.destination_id = d.id
      WHERE tp.is_active = TRUE
      ORDER BY tp.id
      LIMIT 10
    `);
    console.log('First 10 active packages:');
    pkgs.forEach(p => {
      console.log(`  #${p.id}: ${p.name} - ${p.destination_name}, ${p.destination_location} - price_per_person: ${p.price_per_person} - base_price: ${p.base_price_per_person} - verified: ${p.pricing_verified} - category: ${p.category} - days: ${p.duration_days}`);
    });

    // Get packages from different states/destinations for testing
    const [diverse] = await c.execute(`
      SELECT tp.id, tp.name, d.name as destination_name, d.location as destination_location, tp.base_price_per_person
      FROM travel_packages tp
      JOIN destinations d ON tp.destination_id = d.id
      WHERE tp.is_active = TRUE
      AND tp.base_price_per_person IS NOT NULL
      ORDER BY RAND()
      LIMIT 5
    `);
    console.log('\n5 diverse packages for testing:');
    diverse.forEach(p => {
      console.log(`  #${p.id}: ${p.name} - ${p.destination_name}, ${p.destination_location} - base: ₹${p.base_price_per_person}`);
    });

    await c.release();
    await pool.end();
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
run();
