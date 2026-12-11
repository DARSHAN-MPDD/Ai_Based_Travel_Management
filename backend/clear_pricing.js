const { pool } = require('./config/database');

async function run() {
  const c = await pool.getConnection();
  try {
    // Delete old pricing data (keeping bookings, payments, users, etc.)
    console.log('Deleting old pricing data...');
    
    await c.execute('DELETE FROM departure_transport_estimates');
    console.log('  departure_transport_estimates deleted');
    
    await c.execute('DELETE FROM package_pricing_components');
    console.log('  package_pricing_components deleted');
    
    await c.execute('DELETE FROM sightseeing_activity_charges');
    console.log('  sightseeing_activity_charges deleted');
    
    await c.execute('DELETE FROM local_transport_costs');
    console.log('  local_transport_costs deleted');
    
    await c.execute('DELETE FROM meal_costs');
    console.log('  meal_costs deleted');
    
    await c.execute('DELETE FROM accommodation_options');
    console.log('  accommodation_options deleted');
    
    await c.execute('DELETE FROM pricing_sources');
    console.log('  pricing_sources deleted');
    
    // Reset package pricing fields
    await c.execute('UPDATE travel_packages SET base_price_per_person = NULL, tax_percentage = NULL, pricing_verified = FALSE, pricing_last_updated = NULL, pricing_notes = NULL');
    console.log('  travel_packages pricing fields reset');

    await c.release();
    await pool.end();
    console.log('\nOld pricing data cleared. Ready to re-seed.');
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
run();
