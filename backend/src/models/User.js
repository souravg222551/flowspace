const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    dailyMinutes: {
      type: Number,
      default: 120, // free time per day for planned tasks
      min: 15,
      max: 720,
    },
    // Time already worked today, so finished work does not free up more time
    workedDate: { type: String, default: '' },
    workedMinutes: { type: Number, default: 0 },
  },
  { timestamps: true } // auto-adds createdAt and updatedAt fields
);

module.exports = mongoose.model('User', userSchema);