const { pool } = require('./config/database');

// Pricing models by destination category (all estimates, clearly labeled)
const CATEGORY_PRICING = {
  'Hill Station': {
    accommodation: { budget: 1500, standard: 2500, premium: 4500, luxury: 8000 },
    food_per_day: 600,
    local_transport_per_day: 800,
    sightseeing_per_day: 500,
    other_per_day: 300
  },
  'Beach': {
    accommodation: { budget: 2000, standard: 3500, premium: 6000, luxury: 10000 },
    food_per_day: 700,
    local_transport_per_day: 600,
    sightseeing_per_day: 400,
    other_per_day: 300
  },
  'Heritage': {
    accommodation: { budget: 1800, standard: 3000, premium: 5000, luxury: 9000 },
    food_per_day: 500,
    local_transport_per_day: 700,
    sightseeing_per_day: 600,
    other_per_day: 200
  },
  'Adventure': {
    accommodation: { budget: 1200, standard: 2000, premium: 3500, luxury: 6000 },
    food_per_day: 500,
    local_transport_per_day: 900,
    sightseeing_per_day: 700,
    other_per_day: 400
  },
  'Backwaters': {
    accommodation: { budget: 2500, standard: 4000, premium: 6500, luxury: 11000 },
    food_per_day: 600,
    local_transport_per_day: 500,
    sightseeing_per_day: 300,
    other_per_day: 200
  },
  'Wildlife': {
    accommodation: { budget: 2000, standard: 3500, premium: 5500, luxury: 9000 },
    food_per_day: 600,
    local_transport_per_day: 1000,
    sightseeing_per_day: 800,
    other_per_day: 300
  },
  'Pilgrimage': {
    accommodation: { budget: 1000, standard: 1800, premium: 3000, luxury: 5000 },
    food_per_day: 400,
    local_transport_per_day: 400,
    sightseeing_per_day: 200,
    other_per_day: 100
  },
  'City': {
    accommodation: { budget: 2000, standard: 3500, premium: 5500, luxury: 9000 },
    food_per_day: 600,
    local_transport_per_day: 500,
    sightseeing_per_day: 400,
    other_per_day: 300
  },
  'Island': {
    accommodation: { budget: 3000, standard: 5000, premium: 8000, luxury: 13000 },
    food_per_day: 700,
    local_transport_per_day: 700,
    sightseeing_per_day: 500,
    other_per_day: 400
  },
  'Family': {
    accommodation: { budget: 1500, standard: 2500, premium: 4000, luxury: 7000 },
    food_per_day: 500,
    local_transport_per_day: 600,
    sightseeing_per_day: 400,
    other_per_day: 200
  },
  'Nature': {
    accommodation: { budget: 1500, standard: 2500, premium: 4000, luxury: 7000 },
    food_per_day: 500,
    local_transport_per_day: 600,
    sightseeing_per_day: 400,
    other_per_day: 200
  }
};

const DEFAULT_CATEGORY = 'Family';

// Departure transport estimates from major Indian cities to destination states
// These are estimates - real fares vary by date, operator, availability
const DEPARTURE_TRANSPORT_MODEL = {
  // From Bengaluru, Karnataka
  'Bengaluru, Karnataka': {
    'Karnataka': { train: 500, bus: 300, flight: null, private_car: 2500, self_drive: 1500 },
    'Kerala': { train: 700, bus: 600, flight: 2500, private_car: 4500, self_drive: 2800 },
    'Tamil Nadu': { train: 600, bus: 400, flight: 2200, private_car: 3500, self_drive: 2200 },
    'Goa': { train: 800, bus: 700, flight: 2800, private_car: 5000, self_drive: 3200 },
    'Maharashtra': { train: 900, bus: 800, flight: 3000, private_car: 6000, self_drive: 3800 },
    'Delhi': { train: 1500, bus: null, flight: 4500, private_car: null, self_drive: null },
    'Rajasthan': { train: 1200, bus: null, flight: 4000, private_car: null, self_drive: null },
    'West Bengal': { train: 1800, bus: null, flight: 5000, private_car: null, self_drive: null },
    'default': { train: 1000, bus: 800, flight: 3500, private_car: 5000, self_drive: 3000 }
  },
  // From Mumbai, Maharashtra
  'Mumbai, Maharashtra': {
    'Maharashtra': { train: 300, bus: 200, flight: null, private_car: 1500, self_drive: 1000 },
    'Goa': { train: 400, bus: 300, flight: 1800, private_car: 2500, self_drive: 1800 },
    'Gujarat': { train: 500, bus: 400, flight: 2200, private_car: 3000, self_drive: 2000 },
    'Rajasthan': { train: 700, bus: 600, flight: 2800, private_car: 4000, self_drive: 2800 },
    'Karnataka': { train: 800, bus: 700, flight: 2500, private_car: 5000, self_drive: 3200 },
    'Kerala': { train: 1000, bus: 900, flight: 3000, private_car: 6000, self_drive: 3800 },
    'Delhi': { train: 1200, bus: null, flight: 3500, private_car: null, self_drive: null },
    'default': { train: 900, bus: 800, flight: 3500, private_car: 5000, self_drive: 3000 }
  },
  // From Delhi
  'Delhi, Delhi': {
    'Delhi': { train: 200, bus: 150, flight: null, private_car: 1000, self_drive: 600 },
    'Rajasthan': { train: 500, bus: 400, flight: 2200, private_car: 3000, self_drive: 1800 },
    'Uttar Pradesh': { train: 400, bus: 300, flight: 2000, private_car: 2500, self_drive: 1500 },
    'Uttarakhand': { train: 500, bus: 400, flight: 2500, private_car: 3000, self_drive: 2000 },
    'Himachal Pradesh': { train: null, bus: 600, flight: 3000, private_car: 3500, self_drive: 2500 },
    'Punjab': { train: 400, bus: 300, flight: null, private_car: 2000, self_drive: 1200 },
    'Jammu and Kashmir': { train: null, bus: null, flight: 4500, private_car: null, self_drive: null },
    'default': { train: 800, bus: 700, flight: 3500, private_car: 4000, self_drive: 2500 }
  },
  // From Chennai, Tamil Nadu
  'Chennai, Tamil Nadu': {
    'Tamil Nadu': { train: 300, bus: 200, flight: null, private_car: 1500, self_drive: 1000 },
    'Kerala': { train: 500, bus: 400, flight: 2000, private_car: 3000, self_drive: 2000 },
    'Karnataka': { train: 600, bus: 500, flight: 2500, private_car: 3500, self_drive: 2500 },
    'Andhra Pradesh': { train: 400, bus: 300, flight: 2200, private_car: 2500, self_drive: 1800 },
    'Maharashtra': { train: 1000, bus: 900, flight: 3000, private_car: 6000, self_drive: 3800 },
    'default': { train: 900, bus: 800, flight: 3500, private_car: 5000, self_drive: 3000 }
  },
  // From Hyderabad, Telangana
  'Hyderabad, Telangana': {
    'Telangana': { train: 200, bus: 150, flight: null, private_car: 1000, self_drive: 600 },
    'Andhra Pradesh': { train: 300, bus: 200, flight: null, private_car: 1500, self_drive: 1000 },
    'Karnataka': { train: 500, bus: 400, flight: 2000, private_car: 2500, self_drive: 1800 },
    'Maharashtra': { train: 700, bus: 600, flight: 2500, private_car: 4000, self_drive: 2800 },
    'Tamil Nadu': { train: 800, bus: 700, flight: 2800, private_car: 5000, self_drive: 3200 },
    'default': { train: 900, bus: 800, flight: 3500, private_car: 5000, self_drive: 3000 }
  },
  // From Kolkata, West Bengal
  'Kolkata, West Bengal': {
    'West Bengal': { train: 200, bus: 150, flight: null, private_car: 1000, self_drive: 600 },
    'Odisha': { train: 400, bus: 300, flight: 2200, private_car: 2500, self_drive: 1500 },
    'Bihar': { train: 500, bus: 400, flight: null, private_car: 3000, self_drive: 2000 },
    'Assam': { train: 700, bus: 600, flight: 2800, private_car: null, self_drive: null },
    'Sikkim': { train: null, bus: 800, flight: 3000, private_car: 3500, self_drive: 2500 },
    'default': { train: 900, bus: 800, flight: 3500, private_car: 5000, self_drive: 3000 }
  }
};

const MAJOR_DEPARTURE_CITIES = [
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Delhi', state: 'Delhi' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Kochi', state: 'Kerala' }
];

const TAX_PERCENTAGE = 5;

async function run() {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();

    // Get all active packages
    const [packages] = await c.execute(
      `SELECT tp.id, tp.name, tp.destination_id, tp.duration_days, tp.category,
              d.name AS destination_name, d.location AS destination_state, d.slug AS dest_slug
       FROM travel_packages tp
       JOIN destinations d ON tp.destination_id = d.id
       WHERE tp.is_active = TRUE
       ORDER BY tp.id`
    );

    console.log(`Found ${packages.length} active packages`);

    // Insert pricing sources
    const sources = [
      { name: 'TravelMind AI Pricing Model', type: 'market_estimate', url: null, loc: 'India', period: '2026', verified: 'estimated', note: 'Market-based estimate, not a supplier quotation' },
      { name: 'Indian Railways', type: 'transport', url: 'https://www.indianrail.gov.in', loc: 'India', period: '2026', verified: 'estimated', note: 'Published train fare estimates' },
      { name: 'State Road Transport', type: 'transport', url: null, loc: 'India', period: '2026', verified: 'estimated', note: 'Published bus fare estimates' },
      { name: 'Domestic Airlines', type: 'transport', url: null, loc: 'India', period: '2026', verified: 'estimated', note: 'Published flight fare estimates' },
      { name: 'Hotel Aggregators', type: 'hotel', url: null, loc: 'India', period: '2026', verified: 'estimated', note: 'Published hotel rate estimates' },
      { name: 'Ministry of Tourism', type: 'government', url: 'https://www.tourism.gov.in', loc: 'India', period: '2026', verified: 'verified', note: 'Official entry fee information' }
    ];

    const sourceIds = {};
    for (const s of sources) {
      const [r] = await c.execute(
        `INSERT INTO pricing_sources (source_name, source_type, source_url, location, pricing_period, verification_status, notes) VALUES (?,?,?,?,?,?,?)`,
        [s.name, s.type, s.url, s.loc, s.period, s.verified, s.note]
      );
      sourceIds[s.name] = r.insertId;
    }

    const today = new Date().toISOString().split('T')[0];

    for (const pkg of packages) {
      const cat = CATEGORY_PRICING[pkg.category] || CATEGORY_PRICING[DEFAULT_CATEGORY];
      const nights = Math.max(1, pkg.duration_days - 1);
      const days = pkg.duration_days;

      // Use standard category as default
      const stdAccom = cat.accommodation.standard;
      const accTotal = stdAccom * nights;
      const accPerNight = stdAccom;

      // Insert accommodation option
      await c.execute(
        `INSERT INTO accommodation_options (package_id, hotel_name, hotel_location, hotel_category, room_type, room_capacity, check_in_time, check_out_time, nights, cost_per_night, total_cost, meal_plan, is_verified, source_id, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'Standard Category Hotel (estimated)', pkg.destination_state, 'standard', 'Double Room', 2, '14:00:00', '11:00:00', nights, accPerNight, accTotal, 'breakfast', false, sourceIds['Hotel Aggregators'], today, null, today, null, 'Estimated accommodation – confirmation required']
      );

      // Insert meal costs (breakfast included, lunch/dinner excluded by default)
      const breakfastCost = 200 * days;
      const lunchCost = 300 * days;
      const dinnerCost = 400 * days;

      await c.execute(
        `INSERT INTO meal_costs (package_id, meal_type, included_in_package, cost_per_person_per_day, days, total_cost, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'breakfast', true, 200, days, breakfastCost, sourceIds['Hotel Aggregators'], true, today, null, today, null, 'Breakfast included in package (estimated)']
      );
      await c.execute(
        `INSERT INTO meal_costs (package_id, meal_type, included_in_package, cost_per_person_per_day, days, total_cost, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'lunch', false, 300, days, lunchCost, sourceIds['Hotel Aggregators'], true, today, null, today, null, 'Lunch not included (estimated)']
      );
      await c.execute(
        `INSERT INTO meal_costs (package_id, meal_type, included_in_package, cost_per_person_per_day, days, total_cost, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'dinner', false, 400, days, dinnerCost, sourceIds['Hotel Aggregators'], true, today, null, today, null, 'Dinner not included (estimated)']
      );

      // Insert local transport
      const localTransportTotal = cat.local_transport_per_day * days;
      await c.execute(
        `INSERT INTO local_transport_costs (package_id, transport_type, vehicle_category, description, trips_per_day, days, cost_per_trip, total_cost, is_shared, shared_capacity, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'local_sightseeing', 'sedan', 'Local sightseeing transport (estimated)', 1, days, cat.local_transport_per_day, localTransportTotal, true, 4, sourceIds['TravelMind AI Pricing Model'], true, today, null, today, null, 'Estimated local transport – confirmation required']
      );

      // Insert sightseeing charges
      const sightseeingTotal = cat.sightseeing_per_day * days;
      await c.execute(
        `INSERT INTO sightseeing_activity_charges (package_id, attraction_name, attraction_location, entry_fee_per_person, activity_charge_per_person, guide_charge_per_group, camera_fee, other_fee, total_cost, is_included, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'Main attractions (' + pkg.destination_name + ')', pkg.destination_state, cat.sightseeing_per_day, 0, 500, 0, 0, sightseeingTotal, false, sourceIds['Ministry of Tourism'], true, today, null, today, null, 'Estimated sightseeing charges – confirmation required']
      );

      // Insert other expenses
      const otherTotal = cat.other_per_day * days;
      await c.execute(
        `INSERT INTO package_pricing_components (package_id, expense_category, component_name, amount, currency, pricing_unit, quantity, is_shared, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'other_expenses', 'Driver allowance, parking, tolls, travel assistance', otherTotal, 'INR', 'per_package', 1, false, sourceIds['TravelMind AI Pricing Model'], true, today, null, today, null, 'Estimated operational expenses – confirmation required']
      );

      // Insert taxes component
      await c.execute(
        `INSERT INTO package_pricing_components (package_id, expense_category, component_name, amount, currency, pricing_unit, quantity, is_shared, source_id, is_estimate, valid_from, valid_to, last_updated, updated_by, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pkg.id, 'taxes', 'GST and applicable taxes', 0, 'INR', 'per_person', 1, false, sourceIds['TravelMind AI Pricing Model'], true, today, null, today, null, 'Tax calculated at checkout (5% GST)']
      );

      // Insert departure transport estimates from major cities
      for (const depCity of MAJOR_DEPARTURE_CITIES) {
        const stateKey = depCity.city + ', ' + depCity.state;
        const destState = pkg.destination_state || '';
        let transportData = null;

        if (DEPARTURE_TRANSPORT_MODEL[stateKey]) {
          transportData = DEPARTURE_TRANSPORT_MODEL[stateKey][destState] || DEPARTURE_TRANSPORT_MODEL[stateKey].default;
        }

        if (!transportData) continue;

        for (const [mode, oneWayFare] of Object.entries(transportData)) {
          if (oneWayFare === null) continue;
          const returnFare = oneWayFare * 2;

          await c.execute(
            `INSERT INTO departure_transport_estimates (package_id, departure_city, departure_state, destination_city, destination_state, transport_mode, route_distance_km, estimated_travel_time_hours, one_way_fare, return_fare, additional_charges, total_fare, is_direct_route, source_name, source_url, last_checked, is_estimate, valid_from, valid_to) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [pkg.id, depCity.city, depCity.state, pkg.destination_name, destState, mode, null, null, oneWayFare, returnFare, 0, oneWayFare + returnFare, true, sourceIds['TravelMind AI Pricing Model'], null, today, true, today, null]
          );
        }
      }

      // Update package base price fields
      const basePrice = Math.round((accTotal / 1 + (200+300+400) + cat.local_transport_per_day + cat.sightseeing_per_day + cat.other_per_day) * (1 + TAX_PERCENTAGE/100));
      await c.execute(
        `UPDATE travel_packages SET base_price_per_person = ?, tax_percentage = ?, pricing_verified = FALSE, pricing_last_updated = ? WHERE id = ?`,
        [basePrice, TAX_PERCENTAGE, today, pkg.id]
      );
    }

    await c.commit();
    console.log('Pricing seed completed for', packages.length, 'packages');
  } catch (e) {
    await c.rollback();
    console.error('Pricing seed error:', e);
    throw e;
  } finally {
    c.release();
    process.exit(0);
  }
}
run();
