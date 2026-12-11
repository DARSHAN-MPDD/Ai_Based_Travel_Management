const { pool } = require('./config/database');

async function run() {
  const c = await pool.getConnection();
  try {
    const packageId = 268;
    const travelDate = '2027-01-15';

    // Check if package exists
    const [pkg] = await c.execute(
      'SELECT id, name, base_price_per_person, pricing_verified FROM travel_packages WHERE id = ? AND is_active = TRUE',
      [packageId]
    );
    console.log('Package:', pkg);

    // Check pricing components
    const [components] = await c.execute(
      `SELECT * FROM package_pricing_components WHERE package_id = ? AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)`,
      [packageId, travelDate, travelDate]
    );
    console.log('Pricing components:', components.length);
    components.forEach(c => console.log(`  ${c.expense_category}: ${c.component_name} = ₹${c.amount} (estimate: ${c.is_estimate})`));

    // Check accommodation
    const [acc] = await c.execute(
      `SELECT * FROM accommodation_options WHERE package_id = ? AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)`,
      [packageId, travelDate, travelDate]
    );
    console.log('Accommodation:', acc.length);
    acc.forEach(a => console.log(`  ${a.hotel_name} - ₹${a.cost_per_night}/night × ${a.nights} nights = ₹${a.total_cost}`));

    // Check meals
    const [meals] = await c.execute(
      `SELECT * FROM meal_costs WHERE package_id = ? AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)`,
      [packageId, travelDate, travelDate]
    );
    console.log('Meals:', meals.length);
    meals.forEach(m => console.log(`  ${m.meal_type}: included=${m.included_in_package} ₹${m.cost_per_person_per_day}/day × ${m.days} days = ₹${m.total_cost}`));

    // Check local transport
    const [lt] = await c.execute(
      `SELECT * FROM local_transport_costs WHERE package_id = ? AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)`,
      [packageId, travelDate, travelDate]
    );
    console.log('Local transport:', lt.length);
    lt.forEach(t => console.log(`  ${t.transport_type}: ₹${t.cost_per_trip}/trip × ${t.trips_per_day} trips × ${t.days} days = ₹${t.total_cost}`));

    // Check sightseeing
    const [ss] = await c.execute(
      `SELECT * FROM sightseeing_activity_charges WHERE package_id = ? AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)`,
      [packageId, travelDate, travelDate]
    );
    console.log('Sightseeing:', ss.length);
    ss.forEach(s => console.log(`  ${s.attraction_name}: ₹${s.total_cost}`));

    // Check departure transport
    const [dt] = await c.execute(
      `SELECT * FROM departure_transport_estimates WHERE package_id = ? AND departure_city = 'Bengaluru' AND (valid_from IS NULL OR valid_from <= ?) AND (valid_to IS NULL OR valid_to >= ?)`,
      [packageId, travelDate, travelDate]
    );
    console.log('Departure transport (Bengaluru):', dt.length);
    dt.forEach(d => console.log(`  ${d.transport_mode}: ₹${d.one_way_fare}/₹${d.return_fare}`));

    await c.release();
    await pool.end();
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
run();
