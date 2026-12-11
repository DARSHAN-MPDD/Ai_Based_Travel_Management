const http = require('http');

function request(method, url, body, token = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data ? Buffer.byteLength(data) : 0,
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }, (res) => {
      let respData = '';
      res.on('data', chunk => respData += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(respData) }); }
        catch(e) { resolve({ status: res.statusCode, body: respData }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function test() {
  const base = 'http://localhost:3000/api';

  // Register a test user
  console.log('=== Register Test User ===');
  const reg = await request('POST', `${base}/auth/register`, {
    name: 'Test User',
    email: 'test_pricing_' + Date.now() + '@example.com',
    password: 'TestPass123',
    phone: '+91 99999 99999'
  });
  console.log(`Status: ${reg.status}`);
  if (!reg.body.success) {
    console.log(`  Response: ${JSON.stringify(reg.body)}`);
    // Try login instead
    const login = await request('POST', `${base}/auth/login`, {
      email: 'test_pricing_' + Date.now() + '@example.com',
      password: 'TestPass123'
    });
    console.log(`Login status: ${login.status}`);
    return;
  }
  console.log(`  User registered: ${reg.body.data?.name || 'N/A'}`);
  const token = reg.body.data?.token || reg.body.token;

  // Login
  console.log('\n=== Login ===');
  const loginRes = await request('POST', `${base}/auth/login`, {
    email: reg.body.data?.email || 'test@example.com',
    password: 'TestPass123'
  });
  console.log(`Status: ${loginRes.status}`);
  const authToken = loginRes.body.data?.token || token;

  // Get a package for booking
  console.log('\n=== Get Package for Booking ===');
  const pkgs = await request('GET', `${base}/packages?limit=1`);
  const pkg = pkgs.body.data[0];
  console.log(`  Package #${pkg.id}: ${pkg.name} - ${pkg.destination_name}`);

  // Create booking with departure city, transport mode, etc.
  const travelDate = '2027-01-15';
  console.log('\n=== Create Booking ===');
  const booking = await request('POST', `${base}/bookings`, {
    package_id: pkg.id,
    travel_date: travelDate,
    return_date: '2027-01-18',
    travelers: 2,
    departure_city: 'Bengaluru',
    departure_state: 'Karnataka',
    transport_mode: 'train',
    special_requests: 'Window seat preferred'
  }, authToken);
  console.log(`Status: ${booking.status}`);
  if (booking.body.success) {
    console.log(`  Booking ID: ${booking.body.data.booking_id}`);
    console.log(`  Total amount: ₹${booking.body.data.total_amount}`);
    console.log(`  Travelers: ${booking.body.data.travelers}`);
    console.log(`  Departure city: ${booking.body.data.departure_city}`);
    console.log(`  Transport mode: ${booking.body.data.transport_mode}`);
    console.log(`  Price snapshot ID: ${booking.body.data.price_snapshot_id}`);
    console.log(`  Pricing breakdown: ${JSON.stringify(booking.body.data.pricing_breakdown)}`);
  } else {
    console.log(`  Error: ${booking.body.message}`);
  }

  // Get booking details
  if (booking.body.success) {
    console.log('\n=== Get Booking Details ===');
    const bookingDetail = await request('GET', `${base}/bookings/${booking.body.data.id}`, null, authToken);
    console.log(`Status: ${bookingDetail.status}`);
    if (bookingDetail.body.success) {
      console.log(`  Total amount: ₹${bookingDetail.body.data.total_amount}`);
      console.log(`  Price snapshot ID: ${bookingDetail.body.data.price_snapshot_id}`);
    }

    // Verify price snapshot exists
    console.log('\n=== Verify Price Snapshot ===');
    const snapshotId = booking.body.data.price_snapshot_id;
    // We can't directly query the snapshot table via API, but we can check the booking total matches
    const expectedTotal = booking.body.data.pricing_breakdown?.total_booking;
    const actualTotal = booking.body.data.total_amount;
    console.log(`  Expected total: ₹${expectedTotal}`);
    console.log(`  Actual total: ₹${actualTotal}`);
    console.log(`  Match: ${expectedTotal === actualTotal ? 'YES' : 'NO'}`);
  }

  console.log('\n=== Booking Integration Test Completed ===');
}

test().catch(e => console.error('Test error:', e.message));
