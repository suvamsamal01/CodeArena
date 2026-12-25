'use strict';

const mongoose = require('mongoose');

const courseProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trackId: { type: String, required: true, trim: true },
    completedModules: { type: [String], default: [] },
    progressPct: { type: Number, default: 0, min: 0, max: 100 }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

courseProgressSchema.index({ user: 1, trackId: 1 }, { unique: true });

module.exports = mongoose.model('CourseProgress', courseProgressSchema);
