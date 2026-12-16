import express from 'express'
import {
  registerUser,
  loginUser,
  logoutUser,
  getAllUsers,
  blockUser,
  unblockUser,
} from './auth.controller.js'
import { protect, restrictTo } from '../../middlewares/authMiddleware.js';

const router = express.Router()

router.post("/register", registerUser);
router.post('/login',loginUser);
router.post('/logout',protect, logoutUser)

// Protected route to get the logged-in user's profile
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

// Admin user management routes
router.get("/users", protect, restrictTo("admin"), getAllUsers);
router.patch("/users/:id/block", protect, restrictTo("admin"), blockUser);
router.patch("/users/:id/unblock", protect, restrictTo("admin"), unblockUser);

export default router;
