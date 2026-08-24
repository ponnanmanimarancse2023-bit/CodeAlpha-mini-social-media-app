const Follow = require('../models/Follow');
const User = require('../models/User');

// @desc    Follow a user
// @route   POST /api/follow/:id
// @access  Private
const followUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    const currentId = req.user._id.toString();

    if (targetId === currentId) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existing = await Follow.findOne({ follower: currentId, following: targetId });
    if (existing) {
      return res.status(400).json({ message: 'Already following this user' });
    }

    await Follow.create({ follower: currentId, following: targetId });

    await User.findByIdAndUpdate(currentId, { $addToSet: { following: targetId } });
    await User.findByIdAndUpdate(targetId, { $addToSet: { followers: currentId } });

    res.status(201).json({ message: 'User followed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Unfollow a user
// @route   DELETE /api/follow/:id
// @access  Private
const unfollowUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    const currentId = req.user._id.toString();

    const existing = await Follow.findOneAndDelete({ follower: currentId, following: targetId });
    if (!existing) {
      return res.status(400).json({ message: 'You are not following this user' });
    }

    await User.findByIdAndUpdate(currentId, { $pull: { following: targetId } });
    await User.findByIdAndUpdate(targetId, { $pull: { followers: currentId } });

    res.json({ message: 'User unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get a user's followers
// @route   GET /api/follow/:id/followers
// @access  Public
const getFollowers = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('followers', 'username name profilePicture bio');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.followers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get who a user is following
// @route   GET /api/follow/:id/following
// @access  Public
const getFollowing = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('following', 'username name profilePicture bio');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.following);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Check if logged-in user follows target user
// @route   GET /api/follow/:id/status
// @access  Private
const getFollowStatus = async (req, res) => {
  try {
    const existing = await Follow.findOne({ follower: req.user._id, following: req.params.id });
    res.json({ isFollowing: !!existing });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getFollowStatus,
};
