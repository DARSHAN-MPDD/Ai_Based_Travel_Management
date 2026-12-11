const express = require('express');
const router = express.Router();
const c = require('../controllers/stateDestinationController');

router.get('/', c.getStates);
router.get('/destinations/all', c.getAllDestinations);
router.get('/:slug', c.getState);
router.get('/:slug/destinations', c.getStateDestinations);
router.get('/destination/:slug', c.getDestinationBySlug);
router.get('/destination/:slug/images', c.getDestinationImages);
router.get('/destination/:slug/attractions', c.getDestinationAttractions);

module.exports = router;
