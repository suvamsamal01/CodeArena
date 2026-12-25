'use strict';

const mongoose = require('mongoose');

const replySchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 }
  },
  { timestamps: true }
);

const discussionPostSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
    body: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    category: {
      type: String,
      enum: ['DSA', 'Interview Prep', 'Debugging', 'System Design', 'Contests', 'General'],
      default: 'General'
    },
    tags: { type: [String], default: [] },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replies: { type: [replySchema], default: [] }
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

discussionPostSchema.index({ category: 1, createdAt: -1 });
discussionPostSchema.index({ title: 'text', body: 'text' });

module.exports = mongoose.model('DiscussionPost', discussionPostSchema);
