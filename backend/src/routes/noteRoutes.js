const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const {
  getNotes, createNote, getNote, updateNote, deleteNote,
} = require('../controllers/noteController');

router.use(protect);

router.get('/', getNotes);
router.post('/', createNote);
router.get('/:id', getNote);
router.patch('/:id', updateNote);
router.delete('/:id', deleteNote);

module.exports = router;