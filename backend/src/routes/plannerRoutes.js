const express = require('express');
const protect = require('../middleware/auth');
const {
  extractTasks,
  confirmTasks,
  getPlan,
  logWork,
  updateSettings,
} = require('../controllers/plannerController');

const router = express.Router();
router.use(protect);

router.post('/extract', extractTasks);
router.post('/confirm', confirmTasks);
router.get('/plan', getPlan);
router.post('/log', logWork);
router.patch('/settings', updateSettings);

module.exports = router;
