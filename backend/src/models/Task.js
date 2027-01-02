const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    status: {
      type: String,
      enum: ['todo', 'in-progress', 'done'],
      default: 'todo',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    tags: [
      {
        type: String,
      },
    ],
    // Used by the planner
    estimateMinutes: {
      type: Number,
      default: 30,
      min: 5,
    },
    doneMinutes: {
      type: Number,
      default: 0, // work finished so far on a long task
      min: 0,
    },
    isFixed: {
      type: Boolean,
      default: false, // true for events that happen on dueDate, such as a test
    },
    sourceQuote: {
      type: String,
      default: '',
    },
    sourceMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    order: {
      type: Number,
      default: 0, // used to maintain drag-and-drop order within a column
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);