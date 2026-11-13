const express = require('express');
const { body, query, param } = require('express-validator');
const paymentMethodController = require('../controllers/paymentMethodController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

const paymentMethodValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Payment method name is required')
    .isLength({ max: 100 })
    .withMessage('Name must not exceed 100 characters'),
  body('description')
    .optional()
    .trim(),
  body('logo_url')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Logo URL must not exceed 500 characters'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean')
];

const queryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term must not exceed 100 characters'),
  query('status')
    .optional()
    .isIn(['active', 'inactive', 'all'])
    .withMessage('Status must be active, inactive, or all')
];

const idValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Invalid payment method ID')
];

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

router.get('/', queryValidation, validate, paymentMethodController.getPaymentMethods);
router.get('/:id', idValidation, validate, paymentMethodController.getPaymentMethodById);

router.post('/', authenticateToken, authorizeRoles('admin'), paymentMethodValidation, validate, paymentMethodController.createPaymentMethod);
router.put('/:id', authenticateToken, authorizeRoles('admin'), [...idValidation, ...paymentMethodValidation], validate, paymentMethodController.updatePaymentMethod);
router.delete('/:id', authenticateToken, authorizeRoles('admin'), idValidation, validate, paymentMethodController.deletePaymentMethod);

module.exports = router;