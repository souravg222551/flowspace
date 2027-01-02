const Resource = require('../models/Resource');
const Workspace = require('../models/Workspace');
const { cloudinary } = require('../config/cloudinary');

const verifyOwnership = async (workspaceId, userId) => {
  return await Workspace.findOne({ _id: workspaceId, owner: userId });
};

const getFileType = (mimetype) => {
  if (mimetype.includes('pdf')) return 'pdf';
  if (mimetype.includes('image')) return 'image';
  if (mimetype.includes('video')) return 'video';
  if (mimetype.includes('word') || mimetype.includes('document')) return 'doc';
  if (mimetype.includes('text')) return 'txt';
  return 'file';
};

// GET /api/resources?workspace=id&folder=General&type=file&tag=lecture
const getResources = async (req, res) => {
  try {
    const { workspace, folder, type, tag, search } = req.query;
    if (!workspace) return res.status(400).json({ message: 'Workspace required' });

    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const query = { workspace, owner: req.userId };
    if (folder) query.folder = folder;
    if (type) query.type = type;
    if (tag) query.tags = tag;
    if (search) query.$text = { $search: search };

    const resources = await Resource.find(query)
      .sort({ isPinned: -1, createdAt: -1 });
    res.json(resources);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/resources/file (multipart form)
const uploadFile = async (req, res) => {
  try {
    const { workspace, folder, tags, name } = req.body;

    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const resource = await Resource.create({
      name: name || req.file.originalname,
      type: 'file',
      workspace,
      owner: req.userId,
      fileUrl: req.file.path,
      fileType: getFileType(req.file.mimetype),
      fileSize: req.file.size,
      publicId: req.file.filename,
      tags: tags ? tags.split(',').map((t) => t.trim()) : [],
      folder: folder || 'General',
    });

    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/resources/link
const saveLink = async (req, res) => {
  try {
    const { workspace, name, url, folder, tags, color } = req.body;

    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const favicon = `https://www.google.com/s2/favicons?domain=${url}&sz=64`;

    const resource = await Resource.create({
      name: name || url,
      type: 'link',
      workspace,
      owner: req.userId,
      url,
      favicon,
      tags: tags ? tags.split(',').map((t) => t.trim()) : [],
      folder: folder || 'General',
      color: color || '#6366f1',
    });

    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/resources/snippet
const saveSnippet = async (req, res) => {
  try {
    const { workspace, name, content, language, folder, tags, isEncrypted, color } = req.body;

    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const resource = await Resource.create({
      name,
      type: 'snippet',
      workspace,
      owner: req.userId,
      content,
      language: language || 'text',
      isEncrypted: isEncrypted || false,
      tags: tags ? tags.split(',').map((t) => t.trim()) : [],
      folder: folder || 'General',
      color: color || '#6366f1',
    });

    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/resources/:id
const updateResource = async (req, res) => {
  try {
    const resource = await Resource.findOne({ _id: req.params.id, owner: req.userId });
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    const fields = ['name', 'tags', 'folder', 'isPinned', 'color', 'content', 'language'];
    fields.forEach((f) => { if (req.body[f] !== undefined) resource[f] = req.body[f]; });

    await resource.save();
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/resources/:id
const deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findOne({ _id: req.params.id, owner: req.userId });
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    // Delete from Cloudinary if it's a file
    if (resource.publicId) {
      // Cloudinary keeps PDFs with images, and needs the exact type to delete a file.
      const resourceType = { image: 'image', pdf: 'image', video: 'video' }[resource.fileType] || 'raw';
      await cloudinary.uploader.destroy(resource.publicId, { resource_type: resourceType });
    }

    await resource.deleteOne();
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/resources/folders?workspace=id
const getFolders = async (req, res) => {
  try {
    const { workspace } = req.query;
    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const folders = await Resource.distinct('folder', {
      workspace,
      owner: req.userId,
    });
    res.json(folders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getResources, uploadFile, saveLink,
  saveSnippet, updateResource, deleteResource, getFolders,
};