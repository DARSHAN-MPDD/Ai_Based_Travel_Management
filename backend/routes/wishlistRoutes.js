const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const c = require('../controllers/wishlistController');
router.get('/', authenticateToken, c.getWishlist);
router.post('/', authenticateToken, c.addToWishlist);
router.delete('/:id', authenticateToken, c.removeFromWishlist);
module.exports = router;
