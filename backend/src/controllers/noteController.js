const Note = require('../models/Note');
const Workspace = require('../models/Workspace');

const verifyOwnership = async (workspaceId, userId) => {
  return await Workspace.findOne({ _id: workspaceId, owner: userId });
};

// GET /api/notes?workspace=id
const getNotes = async (req, res) => {
  try {
    const { workspace } = req.query;
    if (!workspace) return res.status(400).json({ message: 'Workspace required' });

    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const notes = await Note.find({ workspace, owner: req.userId })
      .sort({ isPinned: -1, updatedAt: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/notes
const createNote = async (req, res) => {
  try {
    const { workspace } = req.body;
    const owns = await verifyOwnership(workspace, req.userId);
    if (!owns) return res.status(403).json({ message: 'Not authorized' });

    const note = await Note.create({
      workspace,
      owner: req.userId,
      title: 'Untitled',
      content: {},
    });
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/notes/:id
const getNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, owner: req.userId });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/notes/:id
const updateNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, owner: req.userId });
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const { title, content, isPinned, coverColor, emoji } = req.body;
    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;
    if (isPinned !== undefined) note.isPinned = isPinned;
    if (coverColor !== undefined) note.coverColor = coverColor;
    if (emoji !== undefined) note.emoji = emoji;

    await note.save();
    res.json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/notes/:id
const deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getNotes, createNote, getNote, updateNote, deleteNote };