const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: 'Untitled',
      trim: true,
    },
    content: {
      type: Object,
      default: {},
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    coverColor: {
      type: String,
      default: '#6366f1',
    },
    emoji: {
      type: String,
      default: '📝',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Note', noteSchema);