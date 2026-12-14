const mongoose = require('mongoose');

const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      minlength: [2, 'Company must be at least 2 characters'],
      maxlength: [100, 'Company must be at most 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status: {VALUE}' },
      default: 'Applied',
    },
    appliedDate: {
      type: Date,
      required: [true, 'Applied date is required'],
    },
    // Next OA / interview / deadline date
    nextDate: { type: Date, default: null },
    // Package in LPA
    package: { type: Number, min: [0, 'Package cannot be negative'], default: null },
    notes: { type: String, trim: true, maxlength: [500, 'Notes must be at most 500 characters'], default: '' },
  },
  { timestamps: true }
);

// Speeds up the most common queries: filter by status, sort by date
applicationSchema.index({ status: 1, appliedDate: -1 });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
