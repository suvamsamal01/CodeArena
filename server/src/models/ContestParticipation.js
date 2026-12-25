'use strict';

const mongoose = require('mongoose');

const contestParticipationSchema = new mongoose.Schema(
  {
    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    score: {
      type: Number,
      default: 0
    },
    penaltyMinutes: {
      type: Number,
      default: 0
    },
    solvedProblems: [
      {
        problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
        solvedAt: { type: Date, default: Date.now },
        attemptsBeforeAc: { type: Number, default: 0 }
      }
    ],
    wrongAttempts: {
      type: Map,
      of: Number,
      default: {}
    },
    joinedAt: {
      type: Date,
      default: Date.now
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

contestParticipationSchema.index({ contest: 1, user: 1 }, { unique: true });
contestParticipationSchema.index({ contest: 1, score: -1, penaltyMinutes: 1 });

module.exports = mongoose.model('ContestParticipation', contestParticipationSchema);
