'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    handle: {
      type: String,
      required: [true, 'Handle is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9_-]{3,28}$/, 'Handle must be 3-28 chars (letters, numbers, _ or -)']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
    },
    passwordHash: {
      type: String,
      required: function () {
        return this.authProvider !== 'google';
      },
      select: false
    },
    googleUid: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined
    },
    photoURL: {
      type: String,
      default: ''
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local'
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student'
    },
    bio: {
      type: String,
      default: '',
      maxlength: 240
    },
    preferredLanguage: {
      type: String,
      enum: ['javascript', 'python', 'cpp', 'java'],
      default: 'javascript'
    },
    solvedProblems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Problem'
      }
    ],
    score: {
      type: Number,
      default: 0
    },
    xp: {
      type: Number,
      default: 0
    },
    level: {
      type: Number,
      default: 1
    },
    badges: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        icon: { type: String, default: 'trophy' },
        description: { type: String, default: '' },
        unlockedAt: { type: Date, default: Date.now }
      }
    ],
    dailyChallengesCompleted: {
      type: [String],
      default: []
    },
    completedPaths: [
      {
        trackId: { type: String, required: true },
        title: { type: String, required: true },
        certificateId: { type: String, required: true },
        completedAt: { type: Date, default: Date.now }
      }
    ],
    rating: {
      type: Number,
      default: 1200
    },
    streak: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastSolvedDate: { type: String, default: null }
    },
    isActive: {
      type: Boolean,
      default: true
    },
    github: {
      id: { type: String, default: null },
      username: { type: String, default: null },
      avatarUrl: { type: String, default: '' },
      accessToken: { type: String, default: null, select: false },
      connectedAt: { type: Date, default: null }
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      }
    }
  }
);

userSchema.index({ score: -1, rating: -1 });

userSchema.methods.verifyPassword = function (plainPassword) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.statics.hashPassword = function (plainPassword) {
  return bcrypt.hash(plainPassword, 12);
};

module.exports = mongoose.model('User', userSchema);
