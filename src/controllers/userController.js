// controllers/userController.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/userModel.js';

export const userController = {
  register: async (req, res) => {
    try {
      const { username, email, password, role } = req.body;

      if (!username || !email || !password) {
        return res.status(400).json({ error: 'Username, email ve password zorunludur' });
      }

      const existingUser = await UserModel.findByEmailOrUsername(email, username);
      if (existingUser.length > 0) {
        return res.status(409).json({ error: 'Bu email veya username zaten kayıtlı' });
      }

      // Şifreyi controller içinde hashle (iş mantığı)
      const hashedPassword = await bcrypt.hash(password, 10);
      const id = await UserModel.create({ username, email, password: hashedPassword, role });

      res.status(201).json({ message: 'User registered', id });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Database error or duplicate username/email' });
    }
  },

  login: async (req, res) => {
    try {
      const { username, email, password } = req.body;

      const rows = await UserModel.findForLogin(username, email);
      if (rows.length === 0) return res.status(404).json({ error: 'User not found' });

      const user = rows[0];
      const match = await bcrypt.compare(password, user.password);
      if (!match) return res.status(400).json({ error: 'Incorrect password' });

      const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      res.json({ message: 'Login successful', token });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  },

  profile: async (req, res) => {
    try {
      const user = await UserModel.getProfile(req.user.id);
      res.json(user);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Database error' });
    }
  },

  getAllUsers: async (req, res) => {
    try {
      const users = await UserModel.getAll();
      res.json(users);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Database error' });
    }
  }
};
