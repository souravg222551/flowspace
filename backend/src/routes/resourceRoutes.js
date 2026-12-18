const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const {
  getResources, uploadFile, saveLink,
  saveSnippet, updateResource, deleteResource, getFolders,
} = require('../controllers/resourceController');

router.use(protect);

router.get('/', getResources);
router.get('/folders', getFolders);
router.post('/file', upload.single('file'), uploadFile);
router.post('/link', saveLink);
router.post('/snippet', saveSnippet);
router.patch('/:id', updateResource);
router.delete('/:id', deleteResource);

module.exports = router;