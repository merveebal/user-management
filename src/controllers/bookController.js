import { db } from '../config/db.js';
import { z } from 'zod';
import { successMessage, errorMessage } from '../utils/helpers.js'; // utils ekleme

// Zod schema
const bookSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  published_year: z.number().int().optional()
});

export const bookController = {
  create: async (req, res) => {
    try {
      const parsed = bookSchema.parse(req.body);
      const { title, author, published_year } = parsed;

      const [result] = await db.query(
        'INSERT INTO books (title, author, published_year) VALUES (?, ?, ?)',
        [title, author, published_year || null]
      );

      res.status(201).json(successMessage(`Book "${title}" created with ID ${result.insertId}`));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(errorMessage(err.errors.map(e => e.message).join(', ')));
      }
      console.error(err);
      res.status(500).json(errorMessage('Database error'));
    }
  },

  list: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT * FROM books');
      res.json(successMessage('Books retrieved', rows));
    } catch (err) {
      console.error(err);
      res.status(500).json(errorMessage('Database error'));
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const parsed = bookSchema.partial().parse(req.body);

      const fields = Object.keys(parsed).map(key => `${key} = ?`).join(', ');
      const values = Object.values(parsed);

      const [result] = await db.query(
        `UPDATE books SET ${fields} WHERE id = ?`,
        [...values, id]
      );

      if (result.affectedRows === 0) return res.status(404).json(errorMessage('Book not found'));

      res.json(successMessage('Book updated'));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(errorMessage(err.errors.map(e => e.message).join(', ')));
      }
      console.error(err);
      res.status(500).json(errorMessage('Database error'));
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const [result] = await db.query('DELETE FROM books WHERE id = ?', [id]);

      if (result.affectedRows === 0) return res.status(404).json(errorMessage('Book not found'));

      res.json(successMessage('Book deleted'));
    } catch (err) {
      console.error(err);
      res.status(500).json(errorMessage('Database error'));
    }
  }
};
