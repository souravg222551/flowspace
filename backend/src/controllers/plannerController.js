const mongoose = require('mongoose');
const Message = require('../models/Message');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const Workspace = require('../models/Workspace');
const { buildPlan } = require('../services/planner');
const { parseExtraction, cleanTask, isValidDate, buildPrompt } = require('../services/extraction');

const MAX_TEXT = 8000;
const DEFAULT_ESTIMATE = 30;

const readText = (value) => (typeof value === 'string' ? value.trim() : '');

const serverError = (res, error) => {
  console.error('Planner error:', error.message);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
};

// POST /api/planner/extract — suggests tasks. Saves nothing.
const extractTasks = async (req, res) => {
  const message = readText(req.body.text);
  const { today } = req.body;

  if (!message) return res.status(400).json({ message: 'Please paste a message first.' });
  if (message.length > MAX_TEXT) {
    return res.status(400).json({ message: 'The message must be 8,000 characters or fewer.' });
  }
  if (!isValidDate(today)) return res.status(400).json({ message: 'A valid date is required.' });
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ message: 'AI is not configured on the server.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: buildPrompt(today) },
          { role: 'user', content: message },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || `Groq status ${response.status}`);

    const content = data.choices?.[0]?.message?.content || '';
    return res.json({ tasks: parseExtraction(content, message, today) });
  } catch (error) {
    console.error('Task extraction failed:', error.message);
    return res.status(502).json({ message: 'AI could not read this message. Please try again.' });
  }
};

// Planner tasks go to an "Inbox" project, so they also appear on the Kanban board.
const findOrCreateInbox = async (userId) => {
  const workspaces = await Workspace.find({ owner: userId }).sort({ createdAt: 1 });
  const inbox = await Project.findOne({
    workspace: { $in: workspaces.map((w) => w._id) },
    isInbox: true,
  });
  if (inbox) return inbox;

  const workspace = workspaces[0] || (await Workspace.create({ name: 'Personal', owner: userId }));
  return Project.create({ name: 'Inbox', workspace: workspace._id, isInbox: true, color: '#10b981' });
};

// POST /api/planner/confirm — saves the tasks the user approved.
const confirmTasks = async (req, res) => {
  const text = readText(req.body.text);
  const tasks = Array.isArray(req.body.tasks)
    ? req.body.tasks.slice(0, 20).map(cleanTask).filter((t) => t.title)
    : [];

  if (!text || text.length > MAX_TEXT || tasks.length === 0) {
    return res.status(400).json({ message: 'Choose at least one task to add.' });
  }

  try {
    const inbox = await findOrCreateInbox(req.userId);
    const source = await Message.create({ owner: req.userId, text });
    const count = await Task.countDocuments({ project: inbox._id, status: 'todo' });
    const created = await Task.insertMany(
      tasks.map((task, i) => ({
        ...task,
        project: inbox._id,
        sourceMessage: source._id,
        order: count + i,
      }))
    );
    return res.status(201).json({ added: created.length });
  } catch (error) {
    return serverError(res, error);
  }
};

// GET /api/planner/plan?today=YYYY-MM-DD
// The plan is built again on every request, so a missed task moves by itself.
const getPlan = async (req, res) => {
  const { today } = req.query;
  if (!isValidDate(today)) return res.status(400).json({ message: 'A valid date is required.' });

  try {
    const [user, workspaces] = await Promise.all([
      User.findById(req.userId),
      Workspace.find({ owner: req.userId }).select('_id'),
    ]);
    if (!user) return res.status(401).json({ message: 'Account not found' });

    const projects = await Project.find({ workspace: { $in: workspaces.map((w) => w._id) } });
    const docs = await Task.find({
      project: { $in: projects.map((p) => p._id) },
      status: { $ne: 'done' },
    });

    const projectById = new Map(projects.map((p) => [String(p._id), p]));
    const tasks = docs.map((t) => {
      const project = projectById.get(String(t.project));
      return {
        id: String(t._id),
        title: t.title,
        description: t.description,
        priority: t.priority,
        dueDate: t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null,
        isFixed: Boolean(t.isFixed),
        // Only the work that is left needs to be planned
        estimateMinutes: Math.max((t.estimateMinutes || DEFAULT_ESTIMATE) - (t.doneMinutes || 0), 5),
        sourceQuote: t.sourceQuote || '',
        project: { id: String(project._id), name: project.name, color: project.color },
      };
    });

    const workedToday = user.workedDate === today ? user.workedMinutes : 0;
    return res.json({
      today,
      workedToday,
      dailyMinutes: user.dailyMinutes,
      tasks,
      ...buildPlan({ tasks, today, dailyMinutes: user.dailyMinutes, workedToday }),
    });
  } catch (error) {
    return serverError(res, error);
  }
};

// POST /api/planner/log — records work on a task. Negative minutes undo a log.
const logWork = async (req, res) => {
  const { taskId, minutes, today } = req.body;
  if (!mongoose.isObjectIdOrHexString(taskId) || !isValidDate(today) ||
      !Number.isInteger(minutes) || minutes === 0 || Math.abs(minutes) > 2400) {
    return res.status(400).json({ message: 'Invalid work log.' });
  }

  try {
    const task = await Task.findById(taskId);
    const project = task && (await Project.findById(task.project));
    const owns = project && (await Workspace.findOne({ _id: project.workspace, owner: req.userId }));
    if (!owns) return res.status(404).json({ message: 'Task not found' });

    task.doneMinutes = Math.max((task.doneMinutes || 0) + minutes, 0);
    if (task.doneMinutes >= (task.estimateMinutes || DEFAULT_ESTIMATE)) task.status = 'done';
    else task.status = task.doneMinutes > 0 ? 'in-progress' : 'todo';
    await task.save();

    const user = await User.findById(req.userId);
    const before = user.workedDate === today ? user.workedMinutes : 0;
    await User.updateOne(
      { _id: req.userId },
      { workedDate: today, workedMinutes: Math.max(before + minutes, 0) }
    );
    return res.json({ status: task.status });
  } catch (error) {
    return serverError(res, error);
  }
};

// PATCH /api/planner/settings
const updateSettings = async (req, res) => {
  const { dailyMinutes } = req.body;
  if (!Number.isInteger(dailyMinutes) || dailyMinutes < 15 || dailyMinutes > 720) {
    return res.status(400).json({ message: 'Daily time must be between 15 minutes and 12 hours.' });
  }
  try {
    await User.updateOne({ _id: req.userId }, { dailyMinutes });
    return res.json({ dailyMinutes });
  } catch (error) {
    return serverError(res, error);
  }
};

module.exports = { extractTasks, confirmTasks, getPlan, logWork, updateSettings };
