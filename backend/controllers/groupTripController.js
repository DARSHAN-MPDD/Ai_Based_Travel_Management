const { pool } = require('../config/database');

const createGroupTrip = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, destination_id, package_id, travel_date, travelers, total_amount } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'name required' });
    const [r] = await pool.execute(
      `INSERT INTO group_trips (name, creator_id, destination_id, package_id, travel_date, travelers, total_amount) VALUES (?,?,?,?,?,?,?)`,
      [name, userId, destination_id || null, package_id || null, travel_date || null, travelers || 1, total_amount || 0]
    );
    await pool.execute(
      `INSERT INTO group_trip_members (group_trip_id, user_id, role, split_amount, payment_status) VALUES (?,?,?,?,?)`,
      [r.insertId, userId, 'owner', 0, 'pending']
    );
    return res.status(201).json({ success: true, data: { id: r.insertId } });
  } catch (e) {
    console.error('Create group trip error:', e);
    return res.status(500).json({ success: false, message: 'Failed to create group trip' });
  }
};

const getGroupTrips = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await pool.execute(
      `SELECT gt.* FROM group_trips gt
       JOIN group_trip_members m ON m.group_trip_id=gt.id
       WHERE m.user_id=? ORDER BY gt.created_at DESC`,
      [userId]
    );
    return res.json({ success: true, data: rows });
  } catch (e) {
    console.error('Get group trips error:', e);
    return res.status(500).json({ success: false, message: 'Failed to retrieve' });
  }
};

const getGroupTripById = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [trips] = await pool.execute('SELECT * FROM group_trips WHERE id=?', [id]);
    if (trips.length === 0) return res.status(404).json({ success: false, message: 'Not found' });
    const [members] = await pool.execute('SELECT * FROM group_trip_members WHERE group_trip_id=?', [id]);
    return res.json({ success: true, data: { ...trips[0], members } });
  } catch (e) {
    console.error('Get group trip error:', e);
    return res.status(500).json({ success: false, message: 'Failed' });
  }
};

const addMember = async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    const { user_id, email, split_amount } = req.body;
    await pool.execute(
      `INSERT INTO group_trip_members (group_trip_id, user_id, email, split_amount) VALUES (?,?,?,?)`,
      [groupId, user_id || null, email || null, split_amount || 0]
    );
    return res.status(201).json({ success: true, message: 'Member added' });
  } catch (e) {
    console.error('Add member error:', e);
    return res.status(500).json({ success: false, message: 'Failed' });
  }
};

const updateSplit = async (req, res) => {
  try {
    const groupId = parseInt(req.params.id);
    const { member_id, split_amount, payment_status } = req.body;
    const fields = [];
    const params = [];
    if (split_amount !== undefined) { fields.push('split_amount=?'); params.push(split_amount); }
    if (payment_status !== undefined) { fields.push('payment_status=?'); params.push(payment_status); }
    if (fields.length === 0) return res.status(400).json({ success: false, message: 'Nothing to update' });
    params.push(member_id, groupId);
    await pool.execute(`UPDATE group_trip_members SET ${fields.join(',')} WHERE id=? AND group_trip_id=?`, params);
    return res.json({ success: true, message: 'Updated' });
  } catch (e) {
    console.error('Update split error:', e);
    return res.status(500).json({ success: false, message: 'Failed' });
  }
};

const deleteGroupTrip = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    const [r] = await pool.execute('DELETE FROM group_trips WHERE id=? AND creator_id=?', [id, userId]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Not found or not owner' });
    return res.json({ success: true, message: 'Deleted' });
  } catch (e) {
    console.error('Delete group trip error:', e);
    return res.status(500).json({ success: false, message: 'Failed' });
  }
};

module.exports = { createGroupTrip, getGroupTrips, getGroupTripById, addMember, updateSplit, deleteGroupTrip };
