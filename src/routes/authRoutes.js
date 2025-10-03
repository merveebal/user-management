import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.js';
import sendEmail from '../../sendEmail.js';
import { successMessage, errorMessage } from '../utils/helpers.js';
import { authenticateToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// Kullanıcı Kaydı
router
  .route('/register')
  .post(async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res
        .status(400)
        .json(errorMessage('Tüm alanlar zorunludur (username, email, password).'));
    }

    // Şifre validasyonu
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      return res
        .status(400)
        .json(errorMessage('Şifre en az 8 karakter, 1 büyük harf ve 1 sayı içermeli.'));
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      // Aynı e-posta kontrolü
      const [existing] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(409).json(errorMessage('Bu e-posta zaten kayıtlı.'));
      }

      // Kullanıcı ekleme
      const [result] = await db.execute(
        'INSERT INTO users (username, email, password, role, account_status) VALUES (?, ?, ?, ?, ?)',
        [username, email, hashedPassword, 'user', 'pending'] // ENUM 'pending' olarak gönderiliyor
      );

      // Verification code
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      await db.execute(
        'UPDATE users SET verification_code = ? WHERE id = ?',
        [verificationCode, result.insertId]
      );

      // Email gönderimi
      try {
        await sendEmail(email, 'Hesap Doğrulama', `Doğrulama kodunuz: ${verificationCode}`);
      } catch (emailErr) {
        console.error('Email gönderim hatası:', emailErr);
      }

      // Response
      res.status(201).json({
        ...successMessage('Kayıt başarılı! Lütfen e-postanızı doğrulayın.'),
        userId: result.insertId
      });
    } catch (err) {
      console.error('Register hatası:', err);
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

// Giriş
router
  .route('/login')
  .post(async (req, res) => {
    const { login, password } = req.body;
    if (!login || !password)
      return res.status(400).json(errorMessage('Email/Username ve şifre gereklidir.'));

    try {
      const [rows] = await db.execute(
        'SELECT * FROM users WHERE (email = ? OR username = ?)',
        [login, login]
      );

      const user = rows[0];
      if (!user) return res.status(404).json(errorMessage('Kullanıcı bulunamadı.'));
      if (user.account_status !== 'active')
        return res.status(403).json(errorMessage('Hesabınız aktif değil.'));

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json(errorMessage('Hatalı şifre.'));

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1h' });

      res.json(successMessage('Giriş başarılı!', { token }));
    } catch (err) {
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

// E-posta Doğrulama
router
  .route('/verify-email')
  .post(async (req, res) => {
    const { email, code } = req.body;
    if (!email || !code)
      return res.status(400).json(errorMessage('Email ve doğrulama kodu gereklidir.'));

    try {
      const [rows] = await db.execute(
        'SELECT * FROM users WHERE email = ? AND verification_code = ?',
        [email, code]
      );
      if (rows.length === 0) return res.status(400).json(errorMessage('Kod geçersiz veya yanlış.'));

      await db.execute(
        'UPDATE users SET account_status = "active", verification_code = NULL WHERE email = ?',
        [email]
      );

      res.json(successMessage('E-posta doğrulandı, hesabınız aktif hale getirildi.'));
    } catch (err) {
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

// Şifre Sıfırlama Talebi
router
  .route('/forgot-password')
  .post(async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json(errorMessage('Email gereklidir.'));

    try {
      const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
      if (rows.length === 0)
        return res.status(404).json(errorMessage('Bu e-posta ile kayıtlı kullanıcı yok.'));

      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      await db.execute('UPDATE users SET reset_code = ? WHERE email = ?', [resetCode, email]);

      sendEmail(email, 'Şifre Sıfırlama', `Şifrenizi sıfırlamak için kodunuz: ${resetCode}`);
      res.json(successMessage('Şifre sıfırlama kodu e-postanıza gönderildi.'));
    } catch (err) {
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

// Şifre Sıfırlama Onayı
router
  .route('/reset-password')
  .post(async (req, res) => {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json(errorMessage('Email, kod ve yeni şifre zorunludur.'));
    }

    try {
      const [rows] = await db.execute(
        'SELECT * FROM users WHERE email = ? AND reset_code = ?',
        [email, code]
      );
      if (rows.length === 0) return res.status(400).json(errorMessage('Kod geçersiz.'));

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await db.execute(
        'UPDATE users SET password = ?, reset_code = NULL WHERE email = ?',
        [hashedPassword, email]
      );

      res.json(successMessage('Şifre başarıyla sıfırlandı.'));
    } catch (err) {
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

// Profile (korumalı route)
router
  .route('/profile')
  .get(authenticateToken, async (req, res) => {
    try {
      const [rows] = await db.execute(
        'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
        [req.user.id]
      );
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

// Tüm kullanıcılar (sadece admin)
router
  .route('/all-users')
  .get(authenticateToken, authorizeRoles(['admin']), async (req, res) => {
    try {
      const [rows] = await db.execute(
        'SELECT id, username, email, role, created_at FROM users'
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json(errorMessage('Sunucu hatası.'));
    }
  });

export default router;
