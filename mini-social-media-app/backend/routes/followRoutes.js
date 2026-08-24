const express = require('express');
const router = express.Router();
const {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getFollowStatus,
} = require('../controllers/followController');
const { protect } = require('../middleware/authMiddleware');

router.post('/:id', protect, followUser);
router.delete('/:id', protect, unfollowUser);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);
router.get('/:id/status', protect, getFollowStatus);

module.exports = router;
