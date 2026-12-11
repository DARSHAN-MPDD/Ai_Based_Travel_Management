const { pool } = require('../config/database');

async function run() {
  const c = await pool.getConnection();
  try {
    console.log('Starting pricing migration...');

    // 1. pricing_sources
    await c.execute(`CREATE TABLE IF NOT EXISTS pricing_sources (
      id INT AUTO_INCREMENT PRIMARY KEY,
      source_name VARCHAR(150) NOT NULL,
      source_url VARCHAR(500),
      source_type ENUM('hotel','transport','attraction','activity','market_estimate','government','operator') NOT NULL,
      location VARCHAR(150),
      pricing_period VARCHAR(100),
      last_verified DATE,
      verification_status ENUM('verified','estimated','unverified') DEFAULT 'estimated',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_source_type (source_type),
      INDEX idx_verification (verification_status)
    )`);
    console.log('  pricing_sources table ready');

    // 2. package_pricing_components
    await c.execute(`CREATE TABLE IF NOT EXISTS package_pricing_components (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      expense_category ENUM('accommodation','food','local_transport','sightseeing','other_expenses','taxes') NOT NULL,
      component_name VARCHAR(150) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      currency VARCHAR(3) DEFAULT 'INR',
      pricing_unit ENUM('per_night','per_person','per_day','per_package','per_traveler','per_vehicle','per_room') DEFAULT 'per_person',
      quantity DECIMAL(10,2) DEFAULT 1,
      is_shared BOOLEAN DEFAULT FALSE,
      shared_capacity INT DEFAULT 1,
      source_id INT,
      is_estimate BOOLEAN DEFAULT TRUE,
      valid_from DATE,
      valid_to DATE,
      last_updated DATE,
      updated_by INT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      FOREIGN KEY (source_id) REFERENCES pricing_sources(id) ON DELETE SET NULL,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_package (package_id),
      INDEX idx_category (expense_category),
      INDEX idx_estimate (is_estimate)
    )`);
    console.log('  package_pricing_components table ready');

    // 3. accommodation_options
    await c.execute(`CREATE TABLE IF NOT EXISTS accommodation_options (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      hotel_name VARCHAR(150),
      hotel_location VARCHAR(150),
      hotel_address TEXT,
      hotel_category ENUM('budget','standard','premium','luxury') NOT NULL,
      room_type VARCHAR(100),
      room_capacity INT DEFAULT 2,
      check_in_time TIME,
      check_out_time TIME,
      nights INT NOT NULL,
      cost_per_night DECIMAL(10,2) NOT NULL,
      total_cost DECIMAL(10,2) NOT NULL,
      meal_plan ENUM('room_only','breakfast','half_board','full_board','all_inclusive') DEFAULT 'room_only',
      is_verified BOOLEAN DEFAULT FALSE,
      source_id INT,
      valid_from DATE,
      valid_to DATE,
      last_updated DATE,
      updated_by INT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      FOREIGN KEY (source_id) REFERENCES pricing_sources(id) ON DELETE SET NULL,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_package (package_id),
      INDEX idx_category (hotel_category)
    )`);
    console.log('  accommodation_options table ready');

    // 4. meal_costs
    await c.execute(`CREATE TABLE IF NOT EXISTS meal_costs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      meal_type ENUM('breakfast','lunch','dinner','all_meals') NOT NULL,
      included_in_package BOOLEAN DEFAULT FALSE,
      cost_per_person_per_day DECIMAL(10,2) NOT NULL,
      days INT NOT NULL,
      total_cost DECIMAL(10,2) NOT NULL,
      source_id INT,
      is_estimate BOOLEAN DEFAULT TRUE,
      valid_from DATE,
      valid_to DATE,
      last_updated DATE,
      updated_by INT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      FOREIGN KEY (source_id) REFERENCES pricing_sources(id) ON DELETE SET NULL,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_package (package_id),
      INDEX idx_meal (meal_type)
    )`);
    console.log('  meal_costs table ready');

    // 5. local_transport_costs
    await c.execute(`CREATE TABLE IF NOT EXISTS local_transport_costs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      transport_type ENUM('airport_transfer','railway_transfer','local_sightseeing','inter_attraction','vehicle_rental') NOT NULL,
      vehicle_category ENUM('sedan','suv','tempo_traveler','bus','auto','none') DEFAULT 'sedan',
      description TEXT,
      trips_per_day INT DEFAULT 1,
      days INT NOT NULL,
      cost_per_trip DECIMAL(10,2) NOT NULL,
      total_cost DECIMAL(10,2) NOT NULL,
      is_shared BOOLEAN DEFAULT FALSE,
      shared_capacity INT DEFAULT 4,
      source_id INT,
      is_estimate BOOLEAN DEFAULT TRUE,
      valid_from DATE,
      valid_to DATE,
      last_updated DATE,
      updated_by INT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      FOREIGN KEY (source_id) REFERENCES pricing_sources(id) ON DELETE SET NULL,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_package (package_id),
      INDEX idx_type (transport_type)
    )`);
    console.log('  local_transport_costs table ready');

    // 6. sightseeing_activity_charges
    await c.execute(`CREATE TABLE IF NOT EXISTS sightseeing_activity_charges (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      attraction_name VARCHAR(150) NOT NULL,
      attraction_location VARCHAR(150),
      entry_fee_per_person DECIMAL(10,2) DEFAULT 0,
      activity_charge_per_person DECIMAL(10,2) DEFAULT 0,
      guide_charge_per_group DECIMAL(10,2) DEFAULT 0,
      camera_fee DECIMAL(10,2) DEFAULT 0,
      other_fee DECIMAL(10,2) DEFAULT 0,
      total_cost DECIMAL(10,2) NOT NULL,
      is_included BOOLEAN DEFAULT FALSE,
      source_id INT,
      is_estimate BOOLEAN DEFAULT TRUE,
      valid_from DATE,
      valid_to DATE,
      last_updated DATE,
      updated_by INT,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      FOREIGN KEY (source_id) REFERENCES pricing_sources(id) ON DELETE SET NULL,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_package (package_id)
    )`);
    console.log('  sightseeing_activity_charges table ready');

    // 7. departure_transport_estimates
    await c.execute(`CREATE TABLE IF NOT EXISTS departure_transport_estimates (
      id INT AUTO_INCREMENT PRIMARY KEY,
      package_id INT NOT NULL,
      departure_city VARCHAR(100) NOT NULL,
      departure_state VARCHAR(100) NOT NULL,
      destination_city VARCHAR(100) NOT NULL,
      destination_state VARCHAR(100) NOT NULL,
      transport_mode ENUM('train','bus','flight','private_car','self_drive') NOT NULL,
      route_distance_km DECIMAL(10,2),
      estimated_travel_time_hours DECIMAL(10,2),
      one_way_fare DECIMAL(10,2) NOT NULL,
      return_fare DECIMAL(10,2) NOT NULL,
      additional_charges DECIMAL(10,2) DEFAULT 0,
      total_fare DECIMAL(10,2) NOT NULL,
      is_direct_route BOOLEAN DEFAULT TRUE,
      source_name VARCHAR(150),
      source_url VARCHAR(500),
      last_checked DATE,
      is_estimate BOOLEAN DEFAULT TRUE,
      valid_from DATE,
      valid_to DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      INDEX idx_package (package_id),
      INDEX idx_departure (departure_city, departure_state),
      INDEX idx_mode (transport_mode),
      INDEX idx_estimate (is_estimate)
    )`);
    console.log('  departure_transport_estimates table ready');

    // 8. package_price_snapshots
    await c.execute(`CREATE TABLE IF NOT EXISTS package_price_snapshots (
      id INT AUTO_INCREMENT PRIMARY KEY,
      booking_id INT NOT NULL,
      package_id INT NOT NULL,
      departure_city VARCHAR(100),
      departure_state VARCHAR(100),
      transport_mode VARCHAR(50),
      travelers INT NOT NULL,
      accommodation_per_person DECIMAL(10,2) NOT NULL,
      food_per_person DECIMAL(10,2) NOT NULL,
      local_transport_per_person DECIMAL(10,2) NOT NULL,
      sightseeing_per_person DECIMAL(10,2) NOT NULL,
      other_expenses_per_person DECIMAL(10,2) NOT NULL,
      taxes_per_person DECIMAL(10,2) NOT NULL,
      departure_travel_per_person DECIMAL(10,2) NOT NULL,
      return_travel_per_person DECIMAL(10,2) NOT NULL,
      total_per_person DECIMAL(10,2) NOT NULL,
      total_booking DECIMAL(10,2) NOT NULL,
      currency VARCHAR(3) DEFAULT 'INR',
      calculation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      is_estimate BOOLEAN DEFAULT TRUE,
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE CASCADE,
      INDEX idx_booking (booking_id),
      INDEX idx_package (package_id)
    )`);
    console.log('  package_price_snapshots table ready');

    // Extend travel_packages with pricing columns
    const pkgCols = [
      ['base_price_per_person','DECIMAL(10,2)'],
      ['tax_percentage','DECIMAL(5,2) DEFAULT 5.00'],
      ['seasonal_multiplier','DECIMAL(4,2) DEFAULT 1.00'],
      ['pricing_verified','BOOLEAN DEFAULT FALSE'],
      ['pricing_last_updated','DATE'],
      ['pricing_notes','TEXT']
    ];
    for (const [col, type] of pkgCols) {
      const [exists] = await c.execute(
        `SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='travel_packages' AND COLUMN_NAME=?`,
        [col]
      );
      if (exists[0].c === 0) {
        await c.execute(`ALTER TABLE travel_packages ADD COLUMN ${col} ${type}`);
        console.log(`  travel_packages.${col} added`);
      }
    }

    // Extend bookings with departure/transport columns
    const bookingCols = [
      ['departure_city','VARCHAR(100)'],
      ['departure_state','VARCHAR(100)'],
      ['transport_mode','VARCHAR(50)'],
      ['return_date','DATE'],
      ['price_snapshot_id','INT']
    ];
    for (const [col, type] of bookingCols) {
      const [exists] = await c.execute(
        `SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='bookings' AND COLUMN_NAME=?`,
        [col]
      );
      if (exists[0].c === 0) {
        await c.execute(`ALTER TABLE bookings ADD COLUMN ${col} ${type}`);
        console.log(`  bookings.${col} added`);
      }
    }

    // Add FK for price_snapshot_id if not exists
    try {
      await c.execute(`ALTER TABLE bookings ADD CONSTRAINT fk_bookings_price_snapshot FOREIGN KEY (price_snapshot_id) REFERENCES package_price_snapshots(id) ON DELETE SET NULL`);
    } catch (e) {
      if (e.code !== 'ER_CANNOT_ADD_FK_CONSTRAINT' && e.code !== 'ER_DUP_KEYNAME') {
        throw e;
      }
    }

    console.log('Migration completed successfully');
  } catch (e) {
    console.error('Migration error:', e.message);
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}
run().catch(e => { console.error(e); process.exit(1); });
