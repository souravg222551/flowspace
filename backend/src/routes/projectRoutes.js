const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const {
  createProject, getProjects, getProject, updateProject, deleteProject,
} = require('../controllers/projectController');

router.use(protect);

router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProject);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);

module.exports = router;