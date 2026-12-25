'use strict';

const mongoose = require('mongoose');

const mockInterviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    problem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: true
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'c', 'cpp', 'java'],
      default: 'javascript'
    },
    durationMinutes: {
      type: Number,
      default: 30,
      min: 5,
      max: 120
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'expired'],
      default: 'in_progress'
    },
    submittedCode: {
      type: String,
      default: ''
    },
    autoScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },
    reviewFeedback: {
      type: String,
      default: ''
    },
    elapsedSeconds: {
      type: Number,
      default: 0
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

mockInterviewSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('MockInterview', mockInterviewSchema);
