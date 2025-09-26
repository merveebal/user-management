import express from 'express';
import { userController } from '../controllers/userController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

console.log("📦 userRoutes.js yüklendi");

const router = express.Router();

// 🔥 Router log middleware → bu route’a gelen requestleri görebileceğiz
router.use((req, res, next) => {
  console.log(`📡 [ROUTER] ${req.method} ${req.originalUrl}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('📦 Body:', req.body);
  }
  next();
});

// Auth routes
router.post('/register', userController.register);
router.post('/login', userController.login);

// Protected route
router.get('/profile', authenticate, userController.profile);

// Admin-only route
router.get('/all-users', authenticate, authorize(['admin']), userController.getAllUsers);

console.log("✅ userRoutes hazır");

export default router;
