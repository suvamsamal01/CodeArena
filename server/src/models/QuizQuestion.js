'use strict';

const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    topic: { type: String, required: true, trim: true, maxlength: 60 },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    question: { type: String, required: true, maxlength: 2000 },
    codeSnippet: { type: String, default: '' },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 2 && arr.length <= 6,
        message: 'Options must contain 2 to 6 choices'
      }
    },
    // Excluded by default so answers cannot be inspected from the client
    correctIndex: { type: Number, required: true, min: 0, select: false },
    explanation: { type: String, default: '', maxlength: 1000 },
    points: { type: Number, default: 25, min: 5, max: 200 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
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

quizQuestionSchema.index({ topic: 1, difficulty: 1 });

module.exports = mongoose.model('QuizQuestion', quizQuestionSchema);
