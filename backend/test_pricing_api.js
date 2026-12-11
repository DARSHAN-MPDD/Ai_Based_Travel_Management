const http = require('http');

function get(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
  });
}

async function test() {
  const base = 'http://localhost:3000/api';

  console.log('=== Health Check ===');
  const health = await get(`${base}/health`);
  console.log(`Status: ${health.status}, DB: ${health.body.database}`);

  // Test pricing API with package 103 (Bengaluru City Explorer)
  console.log('\n=== Pricing API - Package 103 (no departure) ===');
  const p103 = await get(`${base}/pricing/packages/103`);
  console.log(`Status: ${p103.status}`);
  if (p103.body.success) {
    const b = p103.body.data.breakdown;
    console.log(`  Package: ${p103.body.data.package.name}`);
    console.log(`  Destination: ${p103.body.data.package.destination}`);
    console.log(`  Duration: ${p103.body.data.package.duration_days} days`);
    console.log(`  Total per person: ₹${b.total_per_person}`);
    console.log(`  Total for 2 travelers: ₹${b.total_booking}`);
    console.log(`  Accommodation/person: ₹${b.accommodation_per_person}`);
    console.log(`  Food/person: ₹${b.food_per_person}`);
    console.log(`  Local transport/person: ₹${b.local_transport_per_person}`);
    console.log(`  Sightseeing/person: ₹${b.sightseeing_per_person}`);
    console.log(`  Taxes/person: ₹${b.taxes_per_person}`);
    console.log(`  Departure travel/person: ₹${b.departure_travel_per_person}`);
    console.log(`  Return travel/person: ₹${b.return_travel_per_person}`);
    console.log(`  Departure transport options: ${p103.body.data.departure_transport.length}`);
  } else {
    console.log(`  Error: ${p103.body.message}`);
  }

  // Test with Bengaluru departure
  console.log('\n=== Pricing API - Package 103 (Bengaluru, train, 2 travelers) ===');
  const p103b = await get(`${base}/pricing/packages/103?departure_city=Bengaluru&departure_state=Karnataka&travelers=2&transport_mode=train`);
  if (p103b.body.success) {
    const b = p103b.body.data.breakdown;
    console.log(`  Total per person: ₹${b.total_per_person}`);
    console.log(`  Total for 2 travelers: ₹${b.total_booking}`);
    console.log(`  Departure travel/person: ₹${b.departure_travel_per_person}`);
    console.log(`  Return travel/person: ₹${b.return_travel_per_person}`);
    p103b.body.data.departure_transport.forEach(t => {
      console.log(`    ${t.transport_mode}: ₹${t.one_way_fare}/₹${t.return_fare} (estimate: ${t.is_estimate})`);
    });
  } else {
    console.log(`  Error: ${p103b.body.message}`);
  }

  // Test with Mumbai departure - should differ from Bengaluru
  console.log('\n=== Pricing API - Package 103 (Mumbai, flight, 2 travelers) ===');
  const p103m = await get(`${base}/pricing/packages/103?departure_city=Mumbai&departure_state=Maharashtra&travelers=2&transport_mode=flight`);
  if (p103m.body.success) {
    const b = p103m.body.data.breakdown;
    console.log(`  Total per person: ₹${b.total_per_person}`);
    console.log(`  Total for 2 travelers: ₹${b.total_booking}`);
    console.log(`  Departure travel/person: ₹${b.departure_travel_per_person}`);
    console.log(`  Return travel/person: ₹${b.return_travel_per_person}`);
    p103m.body.data.departure_transport.forEach(t => {
      console.log(`    ${t.transport_mode}: ₹${t.one_way_fare}/₹${t.return_fare} (estimate: ${t.is_estimate})`);
    });
  } else {
    console.log(`  Error: ${p103m.body.message}`);
  }

  // Test with 4 travelers and private car
  console.log('\n=== Pricing API - Package 104 (Coorg Nature Escape, private car, 4 travelers) ===');
  const p104 = await get(`${base}/pricing/packages/104?departure_city=Bengaluru&departure_state=Karnataka&travelers=4&transport_mode=private_car`);
  if (p104.body.success) {
    const b = p104.body.data.breakdown;
    console.log(`  Total per person: ₹${b.total_per_person}`);
    console.log(`  Total for 4 travelers: ₹${b.total_booking}`);
    console.log(`  Accommodation/person: ₹${b.accommodation_per_person}`);
    console.log(`  Subtotal/person: ₹${b.subtotal_per_person}`);
    console.log(`  Taxes/person: ₹${b.taxes_per_person}`);
    console.log(`  Travelers: ${b.traveler_count}`);
  } else {
    console.log(`  Error: ${p104.body.message}`);
  }

  // Test package 105 (different category - Beach)
  console.log('\n=== Pricing API - Package 105 (Gokarna Beach Holiday, bus, 3 travelers) ===');
  const p105 = await get(`${base}/pricing/packages/105?departure_city=Delhi&departure_state=Delhi&travelers=3&transport_mode=bus`);
  if (p105.body.success) {
    const b = p105.body.data.breakdown;
    console.log(`  Total per person: ₹${b.total_per_person}`);
    console.log(`  Total for 3 travelers: ₹${b.total_booking}`);
  } else {
    console.log(`  Error: ${p105.body.message}`);
  }

  // Test package 286 (Siliguri - different state)
  console.log('\n=== Pricing API - Package 286 (Siliguri Tour Package, flight, 1 traveler) ===');
  const p286 = await get(`${base}/pricing/packages/286?departure_city=Chennai&departure_state=Tamil Nadu&travelers=1&transport_mode=flight`);
  if (p286.body.success) {
    const b = p286.body.data.breakdown;
    console.log(`  Total per person: ₹${b.total_per_person}`);
    console.log(`  Total for 1 traveler: ₹${b.total_booking}`);
  } else {
    console.log(`  Error: ${p286.body.message}`);
  }

  console.log('\n=== All API tests completed ===');
}

test().catch(e => console.error('Test error:', e.message));
