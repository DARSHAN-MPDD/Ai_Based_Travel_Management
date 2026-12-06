const express = require('express');
const { param } = require('express-validator');
const imageController = require('../controllers/imageController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

const idValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid ID')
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

// Destination images
router.get('/destination/:id', idValidation, validate, imageController.getDestinationImages);

// Package images
router.get('/package/:id', idValidation, validate, imageController.getPackageImages);

module.exports = router;