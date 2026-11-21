const { pool } = require('../config/database');

const getWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await pool.execute(
      `SELECT w.id, w.item_type, w.item_id, w.created_at,
              CASE WHEN w.item_type='destination' THEN d.name ELSE tp.name END as name,
              CASE WHEN w.item_type='destination' THEN d.image_url ELSE tp.image_url END as image_url,
              CASE WHEN w.item_type='package' THEN tp.price_per_person ELSE d.estimated_budget END as price
       FROM wishlists w
       LEFT JOIN destinations d ON (w.item_type='destination' AND w.item_id=d.id)
       LEFT JOIN travel_packages tp ON (w.item_type='package' AND w.item_id=tp.id)
       WHERE w.user_id = ? ORDER BY w.created_at DESC`,
      [userId]
    );
    return res.json({ success: true, data: rows });
  } catch (e) {
    console.error('Get wishlist error:', e);
    return res.status(500).json({ success: false, message: 'Failed to retrieve wishlist' });
  }
};

const addToWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { item_type, item_id } = req.body;
    if (!['destination','package'].includes(item_type)) {
      return res.status(400).json({ success: false, message: 'item_type must be destination or package' });
    }
    const id = parseInt(item_id);
    if (isNaN(id) || id <= 0) return res.status(400).json({ success: false, message: 'Invalid item_id' });
    await pool.execute('INSERT IGNORE INTO wishlists (user_id, item_type, item_id) VALUES (?,?,?)', [userId, item_type, id]);
    return res.status(201).json({ success: true, message: 'Added to wishlist' });
  } catch (e) {
    console.error('Add wishlist error:', e);
    return res.status(500).json({ success: false, message: 'Failed to add to wishlist' });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = parseInt(req.params.id);
    if (isNaN(id) || id <= 0) return res.status(400).json({ success: false, message: 'Invalid id' });
    const [r] = await pool.execute('DELETE FROM wishlists WHERE id=? AND user_id=?', [id, userId]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, message: 'Removed from wishlist' });
  } catch (e) {
    console.error('Remove wishlist error:', e);
    return res.status(500).json({ success: false, message: 'Failed to remove' });
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
