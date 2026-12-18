const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const {
  createWorkspace, getWorkspaces, getWorkspace, updateWorkspace, deleteWorkspace,
} = require('../controllers/workspaceController');

router.use(protect); // every route below requires login

router.post('/', createWorkspace);
router.get('/', getWorkspaces);
router.get('/:id', getWorkspace);
router.patch('/:id', updateWorkspace);
router.delete('/:id', deleteWorkspace);

module.exports = router;