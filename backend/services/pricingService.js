const { pool } = require('../config/database');

function safeJsonParse(field, fallback = []) {
  if (field === null || field === undefined) return fallback;
  if (typeof field === 'string') {
    try { return JSON.parse(field); } catch (e) { return fallback; }
  }
  if (Array.isArray(field)) return field;
  return fallback;
}

function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

const pricingService = {
  // Get complete pricing breakdown for a package with departure city and travelers
  async getPackagePricing({ packageId, departureCity, departureState, travelers, transportMode, travelDate }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Fetch package
      const [packages] = await connection.execute(
        `SELECT tp.*, d.name AS destination_name, d.location AS destination_location,
                d.state_id, s.name AS state_name, s.slug AS state_slug
         FROM travel_packages tp
         JOIN destinations d ON tp.destination_id = d.id
         LEFT JOIN states s ON d.state_id = s.id
         WHERE tp.id = ? AND tp.is_active = TRUE`,
        [packageId]
      );

      if (packages.length === 0) {
        await connection.rollback();
        return { success: false, message: 'Package not found' };
      }

      const pkg = packages[0];
      const travelerCount = Math.max(1, parseInt(travelers) || 1);

      // Check if pricing tables exist before querying
      const [tablesCheck] = await connection.execute(
        `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.TABLES 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME IN ('pricing_sources','package_pricing_components','accommodation_options','meal_costs','local_transport_costs','sightseeing_activity_charges','departure_transport_estimates')`
      );
      const existingTables = tablesCheck[0].cnt;
      if (existingTables < 7) {
        await connection.rollback();
        return {
          success: false,
          message: 'Pricing tables not initialized. Run the pricing migration first.',
          code: 'PRICING_TABLES_MISSING'
        };
      }

      // Fetch pricing components
      const [components] = await connection.execute(
        `SELECT * FROM package_pricing_components
         WHERE package_id = ?
         AND (valid_from IS NULL OR valid_from <= ?)
         AND (valid_to IS NULL OR valid_to >= ?)
         ORDER BY expense_category, component_name`,
        [packageId, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
      );

      // Fetch accommodation options
      const [accommodations] = await connection.execute(
        `SELECT * FROM accommodation_options
         WHERE package_id = ?
         AND (valid_from IS NULL OR valid_from <= ?)
         AND (valid_to IS NULL OR valid_to >= ?)
         ORDER BY cost_per_night ASC`,
        [packageId, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
      );

      // Fetch meal costs
      const [meals] = await connection.execute(
        `SELECT * FROM meal_costs
         WHERE package_id = ?
         AND (valid_from IS NULL OR valid_from <= ?)
         AND (valid_to IS NULL OR valid_to >= ?)
         ORDER BY meal_type`,
        [packageId, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
      );

      // Fetch local transport costs
      const [localTransport] = await connection.execute(
        `SELECT * FROM local_transport_costs
         WHERE package_id = ?
         AND (valid_from IS NULL OR valid_from <= ?)
         AND (valid_to IS NULL OR valid_to >= ?)
         ORDER BY transport_type`,
        [packageId, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
      );

      // Fetch sightseeing charges
      const [sightseeing] = await connection.execute(
        `SELECT * FROM sightseeing_activity_charges
         WHERE package_id = ?
         AND (valid_from IS NULL OR valid_from <= ?)
         AND (valid_to IS NULL OR valid_to >= ?)
         ORDER BY attraction_name`,
        [packageId, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
      );

      // Fetch departure transport estimates
      let departureTransport = [];
      if (departureCity) {
        const [dt] = await connection.execute(
          `SELECT * FROM departure_transport_estimates
           WHERE package_id = ?
           AND departure_city = ?
           AND (valid_from IS NULL OR valid_from <= ?)
           AND (valid_to IS NULL OR valid_to >= ?)
           ${transportMode ? 'AND transport_mode = ?' : ''}
           ORDER BY total_fare ASC`,
          transportMode
            ? [packageId, departureCity, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0], transportMode]
            : [packageId, departureCity, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
        );
        departureTransport = dt;
      }

      // All departure options for this package (for calculator dropdowns; not used in totals)
      const [allDepartureTransport] = await connection.execute(
        `SELECT departure_city, departure_state, transport_mode, destination_city,
                one_way_fare, return_fare, total_fare
         FROM departure_transport_estimates
         WHERE package_id = ?
           AND (valid_from IS NULL OR valid_from <= ?)
           AND (valid_to IS NULL OR valid_to >= ?)
         ORDER BY departure_state, departure_city, transport_mode`,
        [packageId, travelDate || new Date().toISOString().split('T')[0], travelDate || new Date().toISOString().split('T')[0]]
      );

      await connection.commit();

      // Calculate per-person costs
      const breakdown = this.calculateBreakdown({
        pkg,
        components,
        accommodations,
        meals,
        localTransport,
        sightseeing,
        departureTransport,
        travelerCount,
        departureCity,
        departureState,
        transportMode
      });

      return {
        success: true,
        data: {
          package: {
            id: pkg.id,
            name: pkg.name,
            destination: pkg.destination_name,
            destination_location: pkg.destination_location,
            state: pkg.state_name,
            category: pkg.category,
            duration_days: pkg.duration_days,
            description: pkg.description,
            inclusions: safeJsonParse(pkg.inclusions),
            exclusions: safeJsonParse(pkg.exclusions),
            image_url: pkg.image_url,
            max_travelers: pkg.max_travelers,
            base_price_per_person: pkg.base_price_per_person,
            tax_percentage: pkg.tax_percentage,
            seasonal_multiplier: pkg.seasonal_multiplier,
            pricing_verified: pkg.pricing_verified,
            pricing_last_updated: pkg.pricing_last_updated
          },
          breakdown,
          departure_transport: departureTransport.map(t => ({
            id: t.id,
            transport_mode: t.transport_mode,
            departure_city: t.departure_city,
            departure_state: t.departure_state,
            destination_city: t.destination_city,
            route_distance_km: t.route_distance_km,
            estimated_travel_time_hours: t.estimated_travel_time_hours,
            one_way_fare: t.one_way_fare,
            return_fare: t.return_fare,
            additional_charges: t.additional_charges,
            total_fare: t.total_fare,
            is_direct_route: t.is_direct_route,
            source_name: t.source_name,
            source_url: t.source_url,
            last_checked: t.last_checked,
            is_estimate: t.is_estimate
          })),
          departure_options: allDepartureTransport.map(t => ({
            departure_city: t.departure_city,
            departure_state: t.departure_state,
            transport_mode: t.transport_mode,
            destination_city: t.destination_city,
            one_way_fare: t.one_way_fare,
            return_fare: t.return_fare,
            total_fare: t.total_fare
          })),
          accommodation_options: accommodations.map(a => ({
            id: a.id,
            hotel_name: a.hotel_name,
            hotel_location: a.hotel_location,
            hotel_category: a.hotel_category,
            room_type: a.room_type,
            room_capacity: a.room_capacity,
            check_in_time: a.check_in_time,
            check_out_time: a.check_out_time,
            nights: a.nights,
            cost_per_night: a.cost_per_night,
            total_cost: a.total_cost,
            meal_plan: a.meal_plan,
            is_verified: a.is_verified,
            source_id: a.source_id,
            valid_from: a.valid_from,
            valid_to: a.valid_to,
            last_updated: a.last_updated
          })),
          meal_costs: meals.map(m => ({
            id: m.id,
            meal_type: m.meal_type,
            included_in_package: m.included_in_package,
            cost_per_person_per_day: m.cost_per_person_per_day,
            days: m.days,
            total_cost: m.total_cost,
            is_estimate: m.is_estimate
          })),
          local_transport: localTransport.map(t => ({
            id: t.id,
            transport_type: t.transport_type,
            vehicle_category: t.vehicle_category,
            description: t.description,
            trips_per_day: t.trips_per_day,
            days: t.days,
            cost_per_trip: t.cost_per_trip,
            total_cost: t.total_cost,
            is_shared: t.is_shared,
            shared_capacity: t.shared_capacity,
            is_estimate: t.is_estimate
          })),
          sightseeing: sightseeing.map(s => ({
            id: s.id,
            attraction_name: s.attraction_name,
            attraction_location: s.attraction_location,
            entry_fee_per_person: s.entry_fee_per_person,
            activity_charge_per_person: s.activity_charge_per_person,
            guide_charge_per_group: s.guide_charge_per_group,
            camera_fee: s.camera_fee,
            other_fee: s.other_fee,
            total_cost: s.total_cost,
            is_included: s.is_included,
            is_estimate: s.is_estimate
          })),
          currency: 'INR',
          disclaimer: 'Prices are estimates unless explicitly confirmed by the service provider.'
        }
      };
    } catch (error) {
      await connection.rollback();
      console.error('Get package pricing error:', error);
      return { success: false, message: 'Failed to calculate package pricing' };
    } finally {
      connection.release();
    }
  },

  calculateBreakdown({ pkg, components, accommodations, meals, localTransport, sightseeing, departureTransport, travelerCount, departureCity, departureState, transportMode }) {
    const taxPct = parseFloat(pkg.tax_percentage) || 5;
    const seasonalMultiplier = parseFloat(pkg.seasonal_multiplier) || 1;

    // --- Accommodation per person ---
    // Use the cheapest accommodation option if multiple exist
    let accommodationTotal = 0;
    let accommodationPerPerson = 0;
    let accommodationNights = pkg.duration_days - 1 || 1;

    if (accommodations.length > 0) {
      const acc = accommodations[0];
      accommodationTotal = parseFloat(acc.total_cost) || 0;
      accommodationNights = acc.nights || accommodationNights;
      // Shared room: divide by room capacity (typically 2 per room)
      const roomsNeeded = Math.ceil(travelerCount / (acc.room_capacity || 2));
      accommodationPerPerson = round2((accommodationTotal * roomsNeeded) / travelerCount);
    } else {
      // Fallback: use components
      const accComponents = components.filter(c => c.expense_category === 'accommodation');
      if (accComponents.length > 0) {
        accommodationTotal = accComponents.reduce((sum, c) => sum + parseFloat(c.amount), 0);
        const shared = accComponents.some(c => c.is_shared);
        if (shared) {
          const capacity = Math.max(...accComponents.map(c => c.shared_capacity || 1));
          const roomsNeeded = Math.ceil(travelerCount / capacity);
          accommodationPerPerson = round2((accommodationTotal * roomsNeeded) / travelerCount);
        } else {
          accommodationPerPerson = round2(accommodationTotal / travelerCount);
        }
      }
    }

    // --- Food per person ---
    let foodTotal = 0;
    let foodPerPerson = 0;
    const includedMeals = meals.filter(m => m.included_in_package);
    const excludedMeals = meals.filter(m => !m.included_in_package);

    if (includedMeals.length > 0) {
      foodTotal = includedMeals.reduce((sum, m) => sum + parseFloat(m.total_cost), 0);
      foodPerPerson = round2(foodTotal / travelerCount);
    } else {
      const foodComponents = components.filter(c => c.expense_category === 'food');
      if (foodComponents.length > 0) {
        foodTotal = foodComponents.reduce((sum, c) => sum + parseFloat(c.amount), 0);
        foodPerPerson = round2(foodTotal / travelerCount);
      }
    }

    // --- Local transport per person ---
    let localTransportTotal = 0;
    let localTransportPerPerson = 0;

    if (localTransport.length > 0) {
      const sharedItems = localTransport.filter(t => t.is_shared);
      const nonSharedItems = localTransport.filter(t => !t.is_shared);

      let sharedTotal = sharedItems.reduce((sum, t) => sum + parseFloat(t.total_cost), 0);
      let nonSharedTotal = nonSharedItems.reduce((sum, t) => sum + parseFloat(t.total_cost), 0);

      // Shared transport: divide by capacity
      if (sharedItems.length > 0) {
        const capacity = Math.max(...sharedItems.map(t => t.shared_capacity || 1));
        const vehiclesNeeded = Math.ceil(travelerCount / capacity);
        sharedTotal = sharedTotal * vehiclesNeeded;
      }

      localTransportTotal = sharedTotal + nonSharedTotal * travelerCount;
      localTransportPerPerson = round2(localTransportTotal / travelerCount);
    } else {
      const ltComponents = components.filter(c => c.expense_category === 'local_transport');
      if (ltComponents.length > 0) {
        localTransportTotal = ltComponents.reduce((sum, c) => sum + parseFloat(c.amount), 0);
        localTransportPerPerson = round2(localTransportTotal / travelerCount);
      }
    }

    // --- Sightseeing per person ---
    let sightseeingTotal = 0;
    let sightseeingPerPerson = 0;

    if (sightseeing.length > 0) {
      sightseeingTotal = sightseeing.reduce((sum, s) => sum + parseFloat(s.total_cost), 0);
      // Guide charges are per group, not per person
      const perPersonItems = sightseeing.filter(s => s.entry_fee_per_person > 0 || s.activity_charge_per_person > 0);
      const groupItems = sightseeing.filter(s => s.guide_charge_per_group > 0);

      let perPersonTotal = perPersonItems.reduce((sum, s) => sum + parseFloat(s.total_cost), 0);
      let groupTotal = groupItems.reduce((sum, s) => sum + parseFloat(s.total_cost), 0);

      // Group items: divide by traveler count
      sightseeingTotal = perPersonTotal + groupTotal;
      sightseeingPerPerson = round2(sightseeingTotal / travelerCount);
    } else {
      const ssComponents = components.filter(c => c.expense_category === 'sightseeing');
      if (ssComponents.length > 0) {
        sightseeingTotal = ssComponents.reduce((sum, c) => sum + parseFloat(c.amount), 0);
        sightseeingPerPerson = round2(sightseeingTotal / travelerCount);
      }
    }

    // --- Other expenses per person ---
    let otherExpensesTotal = 0;
    let otherExpensesPerPerson = 0;
    const otherComponents = components.filter(c => c.expense_category === 'other_expenses');
    if (otherComponents.length > 0) {
      otherExpensesTotal = otherComponents.reduce((sum, c) => sum + parseFloat(c.amount), 0);
      otherExpensesPerPerson = round2(otherExpensesTotal / travelerCount);
    }

    // --- Taxes per person ---
    const subtotalPerPerson = round2(
      accommodationPerPerson + foodPerPerson + localTransportPerPerson + sightseeingPerPerson + otherExpensesPerPerson
    );
    const taxesPerPerson = round2(subtotalPerPerson * (taxPct / 100));

    // --- Departure and return travel per person ---
    let departureTravelPerPerson = 0;
    let returnTravelPerPerson = 0;
    let selectedDepartureTransport = null;

    if (departureTransport.length > 0) {
      selectedDepartureTransport = departureTransport[0];
      const oneWay = parseFloat(selectedDepartureTransport.one_way_fare) || 0;
      const ret = parseFloat(selectedDepartureTransport.return_fare) || 0;
      departureTravelPerPerson = round2(oneWay);
      returnTravelPerPerson = round2(ret);
    }

    const travelTotalPerPerson = round2(departureTravelPerPerson + returnTravelPerPerson);

    // --- Totals ---
    const totalPerPerson = round2(subtotalPerPerson + taxesPerPerson + travelTotalPerPerson);
    let totalBooking = round2(totalPerPerson * travelerCount);
    if (totalBooking === 0 && components.length === 0) {
      totalBooking = round2((parseFloat(pkg.price_per_person) || 0) * travelerCount);
    }

    return {
      accommodation_per_person: accommodationPerPerson,
      accommodation_total: round2(accommodationPerPerson * travelerCount),
      accommodation_nights: accommodationNights,

      food_per_person: foodPerPerson,
      food_total: round2(foodPerPerson * travelerCount),
      included_meals: includedMeals.map(m => m.meal_type),

      local_transport_per_person: localTransportPerPerson,
      local_transport_total: round2(localTransportPerPerson * travelerCount),

      sightseeing_per_person: sightseeingPerPerson,
      sightseeing_total: round2(sightseeingPerPerson * travelerCount),

      other_expenses_per_person: otherExpensesPerPerson,
      other_expenses_total: round2(otherExpensesPerPerson * travelerCount),

      subtotal_per_person: subtotalPerPerson,
      subtotal_total: round2(subtotalPerPerson * travelerCount),

      tax_percentage: taxPct,
      taxes_per_person: taxesPerPerson,
      taxes_total: round2(taxesPerPerson * travelerCount),

      departure_travel_per_person: departureTravelPerPerson,
      departure_travel_total: round2(departureTravelPerPerson * travelerCount),
      return_travel_per_person: returnTravelPerPerson,
      return_travel_total: round2(returnTravelPerPerson * travelerCount),

      total_per_person: totalPerPerson,
      total_booking: totalBooking,
      traveler_count: travelerCount,
      seasonal_multiplier: seasonalMultiplier,
      is_estimate: true,
      currency: 'INR'
    };
  },

  // Save price snapshot with booking
  async savePriceSnapshot({ bookingId, packageId, departureCity, departureState, transportMode, travelers, breakdown }) {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(
        `INSERT INTO package_price_snapshots (
          booking_id, package_id, departure_city, departure_state, transport_mode, travelers,
          accommodation_per_person, food_per_person, local_transport_per_person,
          sightseeing_per_person, other_expenses_per_person, taxes_per_person,
          departure_travel_per_person, return_travel_per_person,
          total_per_person, total_booking, is_estimate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bookingId, packageId, departureCity, departureState, transportMode, travelers,
          breakdown.accommodation_per_person, breakdown.food_per_person,
          breakdown.local_transport_per_person, breakdown.sightseeing_per_person,
          breakdown.other_expenses_per_person, breakdown.taxes_per_person,
          breakdown.departure_travel_per_person, breakdown.return_travel_per_person,
          breakdown.total_per_person, breakdown.total_booking, breakdown.is_estimate
        ]
      );
      return { success: true, snapshotId: result.insertId };
    } catch (error) {
      console.error('Save price snapshot error:', error);
      return { success: false, message: 'Failed to save price snapshot' };
    } finally {
      connection.release();
    }
  },

  // Admin: Get all pricing components for a package
  async getPackagePricingAdmin(packageId) {
    const [components] = await pool.execute(
      `SELECT * FROM package_pricing_components WHERE package_id = ? ORDER BY expense_category, component_name`,
      [packageId]
    );
    const [accommodations] = await pool.execute(
      `SELECT * FROM accommodation_options WHERE package_id = ? ORDER BY cost_per_night ASC`,
      [packageId]
    );
    const [meals] = await pool.execute(
      `SELECT * FROM meal_costs WHERE package_id = ? ORDER BY meal_type`,
      [packageId]
    );
    const [localTransport] = await pool.execute(
      `SELECT * FROM local_transport_costs WHERE package_id = ? ORDER BY transport_type`,
      [packageId]
    );
    const [sightseeing] = await pool.execute(
      `SELECT * FROM sightseeing_activity_charges WHERE package_id = ? ORDER BY attraction_name`,
      [packageId]
    );
    const [departureTransport] = await pool.execute(
      `SELECT * FROM departure_transport_estimates WHERE package_id = ? ORDER BY departure_city, transport_mode`,
      [packageId]
    );

    return {
      success: true,
      data: {
        package_id: packageId,
        components: components.map(c => ({
          ...c,
          inclusions: safeJsonParse(c.inclusions),
          exclusions: safeJsonParse(c.exclusions)
        })),
        accommodations,
        meals,
        local_transport: localTransport,
        sightseeing,
        departure_transport: departureTransport
      }
    };
  },

  // Admin: Update pricing component
  async updatePricingComponent(componentId, updates, updatedBy) {
    const allowedFields = ['amount', 'is_estimate', 'valid_from', 'valid_to', 'source_id', 'notes'];
    const setParts = [];
    const params = [];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        setParts.push(`${field} = ?`);
        params.push(updates[field]);
      }
    }

    if (setParts.length === 0) {
      return { success: false, message: 'No valid fields to update' };
    }

    setParts.push('updated_by = ?', 'updated_at = CURRENT_TIMESTAMP');
    params.push(updatedBy, componentId);

    await pool.execute(
      `UPDATE package_pricing_components SET ${setParts.join(', ')} WHERE id = ?`,
      params
    );

    return { success: true, message: 'Pricing component updated' };
  },

  // Admin: Set pricing verified status
  async setPricingVerified(packageId, verified, updatedBy) {
    await pool.execute(
      `UPDATE travel_packages SET pricing_verified = ?, pricing_last_updated = CURRENT_DATE WHERE id = ?`,
      [verified ? 1 : 0, packageId]
    );
    return { success: true, message: `Pricing ${verified ? 'verified' : 'unverified'}` };
  }
};

module.exports = pricingService;
