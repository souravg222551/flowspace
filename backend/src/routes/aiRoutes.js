const express = require('express');
const protect = require('../middleware/auth');
const { breakdownGoal } = require('../controllers/aiController');

const router = express.Router();
router.post('/breakdown', protect, breakdownGoal);

module.exports = router;
