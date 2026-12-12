const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const config = require('../config');

const register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone ? phone.trim() : null;

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 100 characters'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format'
      });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 6 and 128 characters'
      });
    }

    const [existingUsers] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      });
    }

    const saltRounds = config.bcrypt.saltRounds;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const [result] = await pool.execute(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'user')`,
      [trimmedName, normalizedEmail, trimmedPhone, passwordHash]
    );

    const userId = result.insertId;

    const [newUser] = await pool.execute(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    const token = jwt.sign(
      { id: userId, role: 'user' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: newUser[0],
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await pool.execute(
      'SELECT id, name, email, phone, password_hash, role, is_active FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const user = users[0];

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role
        },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
};

const getMe = async (req, res) => {
  try {
    const userId = req.user.id;

    const [users] = await pool.execute(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.json({
      success: true,
      message: 'User profile retrieved',
      data: {
        user: users[0]
      }
    });
  } catch (error) {
    console.error('Get me error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve user profile'
    });
  }
};

const updateMe = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, email, phone } = req.body;

    const trimmedName = name ? name.trim() : null;
    const normalizedEmail = email ? email.trim().toLowerCase() : null;
    const trimmedPhone = phone ? phone.trim() : null;

    if (trimmedName !== null && (trimmedName.length < 2 || trimmedName.length > 100)) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters' });
    }
    if (normalizedEmail !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }
    if (trimmedPhone && !/^[\d\s\-\+\(\)]{10,20}$/.test(trimmedPhone)) {
      return res.status(400).json({ success: false, message: 'Invalid phone number format' });
    }

    if (normalizedEmail) {
      const [existing] = await pool.execute(
        'SELECT id FROM users WHERE email = ? AND id <> ?',
        [normalizedEmail, userId]
      );
      if (existing.length > 0) {
        return res.status(409).json({ success: false, message: 'Email already in use' });
      }
    }

    await pool.execute(
      `UPDATE users SET
         name = COALESCE(?, name),
         email = COALESCE(?, email),
         phone = ?,
         updated_at = NOW()
       WHERE id = ?`,
      [trimmedName, normalizedEmail, trimmedPhone, userId]
    );

    const [updated] = await pool.execute(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: updated[0] }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ success: false, message: 'New password must be between 6 and 128 characters' });
    }

    const [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const matches = await bcrypt.compare(currentPassword, users[0].password_hash);
    if (!matches) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(newPassword, config.bcrypt.saltRounds);
    await pool.execute(
      'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
      [passwordHash, userId]
    );

    return res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to change password' });
  }
};

const deleteMe = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const userId = req.user.id;
    await connection.beginTransaction();

    // Clear admin-attribution pointers so deleting an admin cannot fail on FKs.
    for (const table of [
      'accommodation_options',
      'local_transport_costs',
      'meal_costs',
      'package_pricing_components',
      'sightseeing_activity_charges'
    ]) {
      await connection.execute(`UPDATE ${table} SET updated_by = NULL WHERE updated_by = ?`, [userId]);
    }

    await connection.execute(
      'DELETE p FROM payments p JOIN bookings b ON p.booking_id = b.id WHERE b.user_id = ?',
      [userId]
    );
    await connection.execute(
      'DELETE FROM package_price_snapshots WHERE booking_id IN (SELECT id FROM bookings WHERE user_id = ?)',
      [userId]
    );
    await connection.execute(
      'DELETE FROM itinerary_days WHERE itinerary_id IN (SELECT id FROM itineraries WHERE user_id = ?)',
      [userId]
    );
    for (const table of ['bookings', 'itineraries', 'recommendations', 'reviews', 'user_preferences']) {
      await connection.execute(`DELETE FROM ${table} WHERE user_id = ?`, [userId]);
    }
    await connection.execute('DELETE FROM users WHERE id = ?', [userId]);

    await connection.commit();
    return res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Delete account error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete account' });
  } finally {
    connection.release();
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
  deleteMe
};