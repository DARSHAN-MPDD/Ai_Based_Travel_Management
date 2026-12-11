const express = require('express');
const { body, query, param } = require('express-validator');
const pricingService = require('../services/pricingService');
const { authenticateToken, authorizeRoles, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const validate = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// GET /api/pricing/packages/:id - Get package pricing breakdown
router.get('/packages/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid package ID'),
    query('departure_city').optional().trim(),
    query('departure_state').optional().trim(),
    query('travelers').optional().isInt({ min: 1, max: 20 }).withMessage('Travelers must be 1-20'),
    query('transport_mode').optional().isIn(['train', 'bus', 'flight', 'private_car', 'self_drive']),
    query('travel_date').optional().isISO8601().withMessage('Travel date must be YYYY-MM-DD')
  ],
  validate,
  async (req, res) => {
    try {
      const packageId = parseInt(req.params.id, 10);
      const result = await pricingService.getPackagePricing({
        packageId,
        departureCity: req.query.departure_city || null,
        departureState: req.query.departure_state || null,
        travelers: req.query.travelers || 2,
        transportMode: req.query.transport_mode || null,
        travelDate: req.query.travel_date || null
      });

      if (!result.success) {
        return res.status(result.message === 'Package not found' ? 404 : 500).json(result);
      }

      return res.json(result);
    } catch (error) {
      console.error('Pricing route error:', error);
      return res.status(500).json({ success: false, message: 'Failed to get package pricing' });
    }
  }
);

// GET /api/pricing/packages/:id/admin - Admin: get all pricing data for a package
router.get('/packages/:id/admin',
  authenticateToken,
  authorizeRoles('admin'),
  [param('id').isInt({ min: 1 })],
  validate,
  async (req, res) => {
    try {
      const packageId = parseInt(req.params.id, 10);
      const result = await pricingService.getPackagePricingAdmin(packageId);
      return res.json(result);
    } catch (error) {
      console.error('Admin pricing error:', error);
      return res.status(500).json({ success: false, message: 'Failed to get admin pricing data' });
    }
  }
);

// PUT /api/pricing/components/:id - Admin: update a pricing component
router.put('/components/:id',
  authenticateToken,
  authorizeRoles('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid component ID'),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Amount must be positive'),
    body('is_estimate').optional().isBoolean(),
    body('valid_from').optional().isISO8601(),
    body('valid_to').optional().isISO8601(),
    body('source_id').optional().isInt({ min: 1 }),
    body('notes').optional().trim()
  ],
  validate,
  async (req, res) => {
    try {
      const componentId = parseInt(req.params.id, 10);
      const updates = {};
      const allowed = ['amount', 'is_estimate', 'valid_from', 'valid_to', 'source_id', 'notes'];
      for (const field of allowed) {
        if (req.body[field] !== undefined) updates[field] = req.body[field];
      }

      const result = await pricingService.updatePricingComponent(componentId, updates, req.user.id);
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (error) {
      console.error('Update pricing component error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update pricing component' });
    }
  }
);

// PUT /api/pricing/packages/:id/verify - Admin: set pricing verified status
router.put('/packages/:id/verify',
  authenticateToken,
  authorizeRoles('admin'),
  [param('id').isInt({ min: 1 })],
  body('verified').isBoolean().withMessage('verified must be a boolean'),
  validate,
  async (req, res) => {
    try {
      const packageId = parseInt(req.params.id, 10);
      const result = await pricingService.setPricingVerified(packageId, req.body.verified, req.user.id);
      return res.json(result);
    } catch (error) {
      console.error('Set pricing verified error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update pricing verification' });
    }
  }
);

// POST /api/pricing/snapshot - Save price snapshot with booking
router.post('/snapshot',
  authenticateToken,
  [
    body('booking_id').isInt({ min: 1 }).withMessage('Booking ID is required'),
    body('package_id').isInt({ min: 1 }).withMessage('Package ID is required'),
    body('travelers').isInt({ min: 1, max: 20 }).withMessage('Travelers must be 1-20'),
    body('breakdown').isObject().withMessage('Breakdown object is required')
  ],
  validate,
  async (req, res) => {
    try {
      const { bookingId, packageId, departureCity, departureState, transportMode, travelers, breakdown } = req.body;
      const result = await pricingService.savePriceSnapshot({
        bookingId, packageId, departureCity, departureState, transportMode, travelers, breakdown
      });
      if (!result.success) {
        return res.status(500).json(result);
      }
      return res.status(201).json(result);
    } catch (error) {
      console.error('Save price snapshot error:', error);
      return res.status(500).json({ success: false, message: 'Failed to save price snapshot' });
    }
  }
);

module.exports = router;
