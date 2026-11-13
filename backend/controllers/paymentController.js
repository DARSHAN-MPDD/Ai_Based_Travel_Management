const { pool } = require('../config/database');

const generateTransactionId = () => {
  return `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;
};

// CREATE payment for a booking
const createPayment = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const bookingId = parseInt(req.body.booking_id, 10);
    const userId = req.user.id;

    await connection.beginTransaction();

    const [bookings] = await connection.execute(
      `SELECT b.id, b.booking_id, b.total_amount, b.payment_status,
              tp.name AS package_name, d.name AS destination_name
       FROM bookings b
       JOIN travel_packages tp ON b.package_id = tp.id
       JOIN destinations d ON b.destination_id = d.id
       WHERE b.id = ? AND b.user_id = ?`,
      [bookingId, userId]
    );

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const booking = bookings[0];

    if (booking.payment_status !== 'pending') {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `Booking payment is already ${booking.payment_status}`
      });
    }

    const amount = parseFloat(booking.total_amount);
    const transactionId = generateTransactionId();
    const { payment_method, payer_name, payer_phone, payer_email, address } = req.body;

    const [result] = await connection.execute(
      `INSERT INTO payments (
        booking_id, payment_method, payer_name, payer_phone,
        payer_email, address, amount, status, transaction_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'paid', ?)`,
      [
        booking.id,
        payment_method,
        payer_name.trim(),
        payer_phone.trim(),
        payer_email?.trim() || null,
        address?.trim() || null,
        amount,
        transactionId
      ]
    );

    await connection.execute(
      `UPDATE bookings
       SET payment_status = 'paid', status = 'CONFIRMED'
       WHERE id = ?`,
      [booking.id]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Payment successful',
      data: {
        payment_id: result.insertId,
        booking_id: booking.booking_id,
        package_name: booking.package_name,
        destination_name: booking.destination_name,
        payment_method,
        amount,
        status: 'paid',
        transaction_id: transactionId
      }
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Create payment error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process payment'
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  createPayment
};