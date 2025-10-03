// userRoutes.js
import express from 'express';
import { userController } from '../controllers/userController.js';
import { authenticateToken, authorizeRoles } from '../middlewares/authMiddleware.js';

console.log("userRoutes.js yüklendi");

const router = express.Router();

// Router log middleware 
router.use((req, res, next) => {
  console.log(` [ROUTER] ${req.method} ${req.originalUrl}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log(' Body:', req.body);
  }
  next();
});

// Auth routes
router
  .route('/register')
  .post(userController.register);

router
  .route('/login')
  .post(userController.login);

// Profile (korumalı route)
router
  .route('/profile')
  .get(authenticateToken, userController.profile);

// Admin-only route
router
  .route('/all-users')
  .get(authenticateToken, authorizeRoles(['admin']), userController.getAllUsers);

console.log("userRoutes hazır");

export default router;
