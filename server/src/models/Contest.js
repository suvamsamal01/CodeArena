'use strict';

const mongoose = require('mongoose');

const contestSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    title: {
      type: String,
      required: [true, 'Contest title is required'],
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      default: '',
      maxlength: 1000
    },
    category: {
      type: String,
      enum: ['Weekly', 'Biweekly', 'Special', 'Practice'],
      default: 'Weekly'
    },
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date,
      required: true,
      validate: {
        validator: function (val) {
          return !this.startTime || val > this.startTime;
        },
        message: 'Contest endTime must be after startTime'
      }
    },
    problems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Problem'
      }
    ],
    isRated: {
      type: Boolean,
      default: true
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
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

contestSchema.virtual('status').get(function () {
  const now = Date.now();
  if (now < this.startTime.getTime()) return 'upcoming';
  if (now <= this.endTime.getTime()) return 'live';
  return 'ended';
});

contestSchema.index({ startTime: 1, endTime: 1 });

module.exports = mongoose.model('Contest', contestSchema);
