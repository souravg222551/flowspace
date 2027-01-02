const Task = require('../models/Task');
const Project = require('../models/Project');
const Workspace = require('../models/Workspace');

// helper: verify the project (via its workspace) belongs to the logged-in user
const verifyProjectOwnership = async (projectId, userId) => {
  const project = await Project.findById(projectId);
  if (!project) return null;
  const workspace = await Workspace.findOne({ _id: project.workspace, owner: userId });
  return workspace ? project : null;
};

// POST /api/tasks
const createTask = async (req, res) => {
  try {
    const { title, description, project, status, priority, dueDate, tags, estimateMinutes } = req.body;
    if (!title || !project) {
      return res.status(400).json({ message: 'Title and project are required' });
    }

    const owns = await verifyProjectOwnership(project, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized for this project' });

    // place new task at the end of its column
    const count = await Task.countDocuments({ project, status: status || 'todo' });

    const task = await Task.create({
      title,
      description,
      project,
      status: status || 'todo',
      priority,
      dueDate,
      tags,
      estimateMinutes,
      order: count,
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/tasks?project=<id>
const getTasks = async (req, res) => {
  try {
    const { project } = req.query;
    if (!project) return res.status(400).json({ message: 'Project query param required' });

    const owns = await verifyProjectOwnership(project, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized for this project' });

    const tasks = await Task.find({ project }).sort({ status: 1, order: 1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const owns = await verifyProjectOwnership(task.project, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const fields = ['title', 'description', 'status', 'priority', 'dueDate', 'tags', 'order', 'estimateMinutes'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) task[field] = req.body[field];
    });

    await task.save();
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const owns = await verifyProjectOwnership(task.project, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    await task.deleteOne();
    res.json({ message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createTask, getTasks, updateTask, deleteTask };