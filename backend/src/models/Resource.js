const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['file', 'link', 'snippet'],
      required: true,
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
    // For files
    fileUrl: String,
    fileType: String,      // pdf, image, doc, video
    fileSize: Number,
    publicId: String,      // Cloudinary public_id for deletion

    // For links
    url: String,
    favicon: String,

    // For snippets
    content: String,
    language: String,      // js, python, css etc.
    isEncrypted: Boolean,  // for secure notes

    // Organization
    tags: [String],
    folder: {
      type: String,
      default: 'General',
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: '#6366f1',
    },
  },
  { timestamps: true }
);

// Text search index
resourceSchema.index({ name: 'text', tags: 'text', content: 'text' });

module.exports = mongoose.model('Resource', resourceSchema);