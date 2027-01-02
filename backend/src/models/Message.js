const mongoose = require('mongoose');

// The original text a user pasted, kept so each task can show where it came from.
const messageSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    text: { type: String, required: true, maxlength: 8000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);
