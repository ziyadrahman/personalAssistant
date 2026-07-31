const express = require('express');
const router = express.Router();
const { getParkingItems, createParkingItem, updateParkingItem, deleteParkingItem } = require('../controllers/parkingLot.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createParkingItemSchema, updateParkingItemSchema } = require('../validators/parkingLot.validator');

router.use(protect);

router.route('/')
  .get(getParkingItems)
  .post(validate(createParkingItemSchema), createParkingItem);

router.route('/:id')
  .patch(validate(updateParkingItemSchema), updateParkingItem)
  .delete(deleteParkingItem);

module.exports = router;
