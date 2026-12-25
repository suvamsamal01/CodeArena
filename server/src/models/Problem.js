'use strict';

const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Case' },
    input: { type: String, required: true },
    expectedOutput: { type: String, required: true },
    isHidden: { type: Boolean, default: false }
  },
  { _id: true }
);

const problemSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
      maxlength: 120
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: true
    },
    topics: {
      type: [String],
      default: []
    },
    targetTime: {
      type: String,
      default: 'O(n)'
    },
    points: {
      type: Number,
      default: function () {
        const diff = this && this.difficulty;
        if (diff === 'Hard') return 300;
        if (diff === 'Medium') return 200;
        return 100;
      }
    },
    description: {
      type: String,
      required: true
    },
    examples: {
      type: [String],
      default: []
    },
    constraints: {
      type: [String],
      default: []
    },
    hint: {
      type: String,
      default: ''
    },
    starterCode: {
      javascript: { type: String, default: '' },
      python: { type: String, default: '' },
      cpp: { type: String, default: '' },
      java: { type: String, default: '' }
    },
    // Excluded by default from all queries so hidden test cases never leak to students
    testCases: {
      type: [testCaseSchema],
      default: [],
      select: false
    },
    timeLimitSec: {
      type: Number,
      default: 2.0,
      min: 0.5,
      max: 10
    },
    memoryLimitKb: {
      type: Number,
      default: 128000,
      min: 16000,
      max: 512000
    },
    stats: {
      totalSubmissions: { type: Number, default: 0 },
      acceptedSubmissions: { type: Number, default: 0 }
    },
    isPublished: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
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

problemSchema.index({ difficulty: 1, topics: 1 });
problemSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Problem', problemSchema);
