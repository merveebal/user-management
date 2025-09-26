import express from 'express';
import { bookController } from '../controllers/bookController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// CRUD routes
router.post('/books', authenticate, authorize(['admin']), bookController.create);
router.get('/books', bookController.list);
router.put('/books/:id', authenticate, authorize(['admin']), bookController.update);
router.delete('/books/:id', authenticate, authorize(['admin']), bookController.delete);

export default router;
