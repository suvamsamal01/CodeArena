'use strict';

const DiscussionPost = require('../models/DiscussionPost');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listPosts = asyncHandler(async (req, res) => {
  const { category, search, limit = 30 } = req.query;
  const filter = {};
  if (category && category !== 'All') filter.category = category;
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(safe, 'i');
    filter.$or = [{ title: re }, { body: re }, { tags: re }];
  }

  const posts = await DiscussionPost.find(filter)
    .populate('author', 'name handle photoURL role')
    .populate('replies.author', 'name handle photoURL role')
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Math.max(1, Number(limit) || 30)));

  res.json({ success: true, posts });
});

const createPost = asyncHandler(async (req, res) => {
  const { title, body, category, tags } = req.body;
  const post = await DiscussionPost.create({
    author: req.user._id,
    title,
    body,
    category: category || 'General',
    tags: Array.isArray(tags) ? tags.slice(0, 6) : []
  });
  await post.populate('author', 'name handle photoURL role');
  res.status(201).json({ success: true, post });
});

const addReply = asyncHandler(async (req, res) => {
  const post = await DiscussionPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Discussion post not found');

  post.replies.push({ author: req.user._id, body: req.body.body });
  await post.save();
  await post.populate('author', 'name handle photoURL role');
  await post.populate('replies.author', 'name handle photoURL role');

  res.status(201).json({ success: true, post });
});

const toggleLike = asyncHandler(async (req, res) => {
  const post = await DiscussionPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Discussion post not found');

  const uid = req.user._id.toString();
  const idx = post.likes.findIndex((id) => id.toString() === uid);
  if (idx >= 0) post.likes.splice(idx, 1);
  else post.likes.push(req.user._id);
  await post.save();

  res.json({ success: true, liked: idx < 0, likesCount: post.likes.length });
});

const deletePost = asyncHandler(async (req, res) => {
  const post = await DiscussionPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Discussion post not found');
  if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own posts.');
  }
  await post.deleteOne();
  res.json({ success: true, message: 'Post deleted' });
});

module.exports = { listPosts, createPost, addReply, toggleLike, deletePost };
