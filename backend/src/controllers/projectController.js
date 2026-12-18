const Project = require('../models/Project');
const Workspace = require('../models/Workspace');

// helper: verify the workspace belongs to the logged-in user
const verifyWorkspaceOwnership = async (workspaceId, userId) => {
  const workspace = await Workspace.findOne({ _id: workspaceId, owner: userId });
  return workspace;
};

// POST /api/projects
const createProject = async (req, res) => {
  try {
    const { name, description, workspace, color } = req.body;
    if (!name || !workspace) {
      return res.status(400).json({ message: 'Name and workspace are required' });
    }

    const owns = await verifyWorkspaceOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized for this workspace' });

    const project = await Project.create({ name, description, workspace, color });
    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/projects?workspace=<id>
const getProjects = async (req, res) => {
  try {
    const { workspace } = req.query;
    if (!workspace) return res.status(400).json({ message: 'Workspace query param required' });

    const owns = await verifyWorkspaceOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized for this workspace' });

    const projects = await Project.find({ workspace }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/projects/:id
const getProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const owns = await verifyWorkspaceOwnership(project.workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/projects/:id
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const owns = await verifyWorkspaceOwnership(project.workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const { name, description, color } = req.body;
    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (color !== undefined) project.color = color;
    await project.save();

    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const owns = await verifyWorkspaceOwnership(project.workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    await project.deleteOne();
    res.json({ message: 'Project deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createProject, getProjects, getProject, updateProject, deleteProject };