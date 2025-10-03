import express from 'express';
import { bookController } from '../controllers/bookController.js';
import { authenticateToken, authorizeRoles } from '../middlewares/authMiddleware.js';


const router = express.Router();

// CRUD routes
router
.post('/books', authenticateToken, authorizeRoles(['admin']), bookController.create)
.get('/books', bookController.list)
.put('/books/:id', authenticateToken, authorizeRoles(['admin']), bookController.update)
.delete('/books/:id', authenticateToken, authorizeRoles(['admin']), bookController.delete)

export default router;
