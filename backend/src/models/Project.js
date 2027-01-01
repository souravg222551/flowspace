const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    color: {
      type: String,
      default: '#6366f1', // default accent color for the project card in UI
    },
    isInbox: {
      type: Boolean,
      default: false, // tasks added from the planner go here
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);