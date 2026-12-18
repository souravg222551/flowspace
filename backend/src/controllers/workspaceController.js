const Workspace = require('../models/Workspace');

// POST /api/workspaces
const createWorkspace = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Workspace name is required' });

    const workspace = await Workspace.create({ name, owner: req.userId });
    res.status(201).json(workspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/workspaces
const getWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find({ owner: req.userId }).sort({ createdAt: -1 });
    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/workspaces/:id
const getWorkspace = async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ _id: req.params.id, owner: req.userId });
    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
    res.json(workspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/workspaces/:id
const updateWorkspace = async (req, res) => {
  try {
    const workspace = await Workspace.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { name: req.body.name },
      { new: true } // return the updated document, not the old one
    );
    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
    res.json(workspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/workspaces/:id
const deleteWorkspace = async (req, res) => {
  try {
    const workspace = await Workspace.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
    res.json({ message: 'Workspace deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createWorkspace, getWorkspaces, getWorkspace, updateWorkspace, deleteWorkspace };