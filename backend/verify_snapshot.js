const { pool } = require('./config/database');

async function run() {
  const c = await pool.getConnection();
  try {
    // Check latest booking and its snapshot
    const [booking] = await c.execute(
      'SELECT id, booking_id, total_amount, price_snapshot_id, departure_city, departure_state, transport_mode FROM bookings ORDER BY id DESC LIMIT 1'
    );
    console.log('Latest booking:', JSON.stringify(booking[0], null, 2));

    // Check the price snapshot
    if (booking[0].price_snapshot_id) {
      const [snapshot] = await c.execute(
        'SELECT * FROM package_price_snapshots WHERE id = ?',
        [booking[0].price_snapshot_id]
      );
      console.log('\nPrice snapshot:', JSON.stringify(snapshot[0], null, 2));
    }

    // Check historical bookings are unchanged
    const [allBookings] = await c.execute(
      'SELECT id, booking_id, total_amount FROM bookings ORDER BY id'
    );
    console.log(`\nTotal bookings: ${allBookings.length}`);
    allBookings.forEach(b => console.log(`  #${b.id}: ${b.booking_id} - ₹${b.total_amount}`));

    await c.release();
    await pool.end();
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}
run();
