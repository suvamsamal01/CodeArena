'use strict';

const mongoose = require('mongoose');

const testResultSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    isHidden: { type: Boolean, default: false },
    passed: { type: Boolean, required: true },
    status: { type: String, required: true },
    timeMs: { type: Number, default: null },
    memoryKb: { type: Number, default: null },
    // Only populated for visible sample test cases (never hidden ones)
    stdout: { type: String, default: null },
    stderr: { type: String, default: null }
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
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
      required: true,
      index: true
    },
    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      default: null
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'c', 'cpp', 'java'],
      required: true
    },
    code: {
      type: String,
      required: true,
      maxlength: 65536
    },
    mode: {
      type: String,
      enum: ['run', 'submit'],
      default: 'submit'
    },
    verdict: {
      type: String,
      enum: [
        'Accepted',
        'Wrong Answer',
        'Time Limit Exceeded',
        'Memory Limit Exceeded',
        'Runtime Error',
        'Compilation Error',
        'Internal Error'
      ],
      required: true
    },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    executionTimeMs: { type: Number, default: null },
    memoryKb: { type: Number, default: null },
    testResults: { type: [testResultSchema], default: [] },
    errorMessage: { type: String, default: null }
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

submissionSchema.index({ user: 1, createdAt: -1 });
submissionSchema.index({ problem: 1, verdict: 1 });
submissionSchema.index({ contest: 1, user: 1 });

module.exports = mongoose.model('Submission', submissionSchema);
