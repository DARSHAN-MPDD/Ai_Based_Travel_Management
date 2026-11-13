const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

const paymentValidation = [
  body('booking_id')
    .notEmpty()
    .withMessage('Booking ID is required')
    .isInt({ min: 1 })
    .withMessage('Booking ID must be a positive integer'),
  body('payment_method')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(['card', 'upi', 'netbanking'])
    .withMessage('Invalid payment method'),
  body('payer_name')
    .trim()
    .notEmpty()
    .withMessage('Payer name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Payer name must be between 2 and 100 characters'),
  body('payer_phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^[0-9]{10,15}$/)
    .withMessage('Phone number must be 10-15 digits'),
  body('payer_email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Email must be valid')
    .isLength({ max: 150 })
    .withMessage('Email must not exceed 150 characters'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address must not exceed 500 characters')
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

router.post('/', authenticateToken, paymentValidation, validate, paymentController.createPayment);

module.exports = router;