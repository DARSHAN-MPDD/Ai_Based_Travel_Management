const { pool } = require('./config/database');

async function run() {
  const c = await pool.getConnection();
  try {
    // Verify pricing tables exist
    const [tables] = await c.execute(`SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND (TABLE_NAME LIKE 'pricing_%' OR TABLE_NAME = 'package_price_snapshots')`);
    console.log('Pricing-related tables:');
    tables.forEach(r => console.log('  -', Object.values(r)[0]));

    // Count records in each pricing table
    const countQueries = [
      'pricing_sources',
      'package_pricing_components',
      'accommodation_options',
      'meal_costs',
      'local_transport_costs',
      'sightseeing_activity_charges',
      'departure_transport_estimates',
      'package_price_snapshots'
    ];

    for (const table of countQueries) {
      const [result] = await c.execute(`SELECT COUNT(*) as cnt FROM ${table}`);
      console.log(`${table}: ${result[0].cnt} records`);
    }

    // Check packages with pricing
    const [pkgCount] = await c.execute(`
      SELECT COUNT(DISTINCT tp.id) as cnt
      FROM travel_packages tp
      WHERE tp.is_active = TRUE
    `);
    console.log(`\nActive packages: ${pkgCount[0].cnt}`);

    const [pkgWithPricing] = await c.execute(`
      SELECT COUNT(DISTINCT tp.id) as cnt
      FROM travel_packages tp
      WHERE tp.is_active = TRUE
      AND tp.base_price_per_person IS NOT NULL
    `);
    console.log(`Packages with base_price_per_person: ${pkgWithPricing[0].cnt}`);

    const [pkgAccommodation] = await c.execute(`
      SELECT COUNT(DISTINCT tp.id) as cnt
      FROM travel_packages tp
      JOIN accommodation_options ao ON ao.package_id = tp.id
      WHERE tp.is_active = TRUE
    `);
    console.log(`Packages with accommodation_options: ${pkgAccommodation[0].cnt}`);

    const [pkgDeparture] = await c.execute(`
      SELECT COUNT(DISTINCT tp.id) as cnt
      FROM travel_packages tp
      JOIN departure_transport_estimates dte ON dte.package_id = tp.id
      WHERE tp.is_active = TRUE
    `);
    console.log(`Packages with departure_transport_estimates: ${pkgDeparture[0].cnt}`);

    // Check sample pricing data
    const [sample] = await c.execute(`
      SELECT tp.id, tp.name, tp.base_price_per_person, tp.tax_percentage,
             d.name as destination, d.location as state
      FROM travel_packages tp
      JOIN destinations d ON tp.destination_id = d.id
      WHERE tp.is_active = TRUE
      LIMIT 5
    `);
    console.log('\nSample packages:');
    sample.forEach(s => console.log(`  #${s.id}: ${s.name} - ${s.destination}, ${s.state} - Base: ₹${s.base_price_per_person}, Tax: ${s.tax_percentage}%`));

    await c.release();
    await pool.end();
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
run();
