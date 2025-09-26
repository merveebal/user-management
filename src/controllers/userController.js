import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.js';

export const userController = {
  register: async (req, res) => {
    try {
      const { username, password, role } = req.body;

      // şifreyi hashle
      const hashedPassword = await bcrypt.hash(password, 10);

      const [result] = await db.query(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [username, hashedPassword, role || 'user']
      );

      res.status(201).json({ message: 'User registered', id: result.insertId });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Database error or duplicate username' });
    }
  },

  login: async (req, res) => {
    try {
      const { username, password } = req.body;

      const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
      const user = rows[0];

      if (!user) return res.status(400).json({ error: 'User not found' });

      const match = await bcrypt.compare(password, user.password);
      if (!match) return res.status(400).json({ error: 'Incorrect password' });

      const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

      res.json({ message: 'Login successful', token });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  },

  profile: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT id, username, role, created_at FROM users WHERE id = ?', [req.user.id]);
      res.json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Database error' });
    }
  },

  getAllUsers: async (req, res) => {
    try {
      const [rows] = await db.query('SELECT id, username, role, created_at FROM users');
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Database error' });
    }
  }
};
