const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getUsers,
  getUserById,
  getMyProfile,
  updateProfile,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile/me', protect, getMyProfile);
router.put('/profile', protect, updateProfile);
router.get('/', getUsers);
router.get('/:id', getUserById);

module.exports = router;
