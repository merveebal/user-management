require('dotenv').config(); // .env dosyasını yükle

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const connection = require('./db');
const nodemailer = require('nodemailer');
const crypto = require('crypto'); // Şifre sıfırlama kodu üretmek için
const sendEmail = require('./sendEmail');

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET; // gizli anahtar .env'den alınır

// JWT doğrulama middleware
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Token bulunamadı.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token geçersiz veya süresi dolmuş.' });
    req.user = user;
    next();
  });
}

// Rol bazlı yetkilendirme middleware
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Yetkilendirme hatası.' });

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Bu işlemi yapmak için yetkiniz yok.' });
    }

    next();
  };
}

// Kayıt
app.post('/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Tüm alanlar zorunludur (username, email, password).' });
  }

  // Şifre kurallarını kontrol et
  const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({ message: 'Şifre en az 8 karakter, 1 büyük harf ve 1 sayı içermeli.' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    // Aynı email var mı kontrol et
    const checkQuery = 'SELECT * FROM users WHERE email = ?';
    connection.query(checkQuery, [email], (checkErr, results) => {
      if (checkErr) {
        console.error('Email kontrol hatası:', checkErr);
        return res.status(500).json({ message: 'Veritabanı hatası.' });
      }

      if (results.length > 0) {
        return res.status(409).json({ message: 'Bu e-posta zaten kayıtlı.' });
      }

      // Kayıt işlemi
      const insertQuery = 'INSERT INTO users (username, email, password, role, account_status) VALUES (?, ?, ?, ?, ?)';
      console.log('🟡 Kayıt verileri:', username, email, hashedPassword);

      connection.query(insertQuery, [username, email, hashedPassword, 'user', 'active'], (insertErr, result) => {
        if (insertErr) {
          console.error('❌ Kayıt hatası:', insertErr);
          return res.status(500).json({ message: 'Kayıt sırasında hata oluştu.', error: insertErr });
        }

        res.status(201).json({ message: '✅ Kayıt başarılı!', userId: result.insertId });
      });
    });

  } catch (error) {
    console.error('Hashing hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası.' });
  }
});

// Giriş - Mail doğrulamalı
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email ve şifre gereklidir.' });
  }

  const query = 'SELECT * FROM users WHERE email = ? AND account_status = "active"';
  connection.query(query, [email], async (err, results) => {
    if (err) {
      console.error('Giriş sorgu hatası:', err);
      return res.status(500).json({ message: 'Sunucu hatası.' });
    }

    const user = results[0];
    if (!user) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Hatalı şifre.' });
    }

    // 6 haneli doğrulama kodu üret
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000); // 10 dakika geçerli

    // Kullanıcıya kodu kaydet
    connection.query(
      'UPDATE users SET login_code = ?, login_code_expiry = ? WHERE email = ?',
      [verificationCode, expiryTime, email],
      (err) => {
        if (err) return res.status(500).json({ message: 'Kod kaydedilemedi.' });

        // Mail gönder
        sendEmail(
          email,
          'Giriş Doğrulama Kodu',
          `Giriş yapmak için kodunuz: ${verificationCode}`
        );

        res.json({ message: 'Giriş kodu mailinize gönderildi. Kod ile giriş yapın.' });
      }
    );
  });
});

// Giriş kodunu doğrulama
app.post('/auth/verify-login', (req, res) => {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ message: 'Email ve kod gereklidir.' });
  }

  connection.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
    if (err) return res.status(500).json({ message: 'Sunucu hatası.' });
    if (results.length === 0) return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });

    const user = results[0];

    if (user.login_code !== code) {
      return res.status(400).json({ message: 'Geçersiz kod.' });
    }

    if (new Date(user.login_code_expiry) < new Date()) {
      return res.status(400).json({ message: 'Kodun süresi dolmuş.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Kod doğrulandıktan sonra temizle
    connection.query('UPDATE users SET login_code = NULL, login_code_expiry = NULL WHERE email = ?', [email]);

    res.json({ message: 'Giriş başarılı!', token });
  });
});

// Şifre sıfırlama için e-posta ile kod gönderme
app.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body;

  if (!email) return res.status(400).json({ message: 'Email gereklidir.' });

  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  const expiryTime = new Date(Date.now() + 10 * 60 * 1000); // 10 dakika geçerli

  connection.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
    if (err) return res.status(500).json({ message: 'Sunucu hatası' });
    if (results.length === 0) return res.status(404).json({ message: 'E-posta bulunamadı' });

    connection.query(
      'UPDATE users SET reset_code = ?, reset_code_expiry = ? WHERE email = ?',
      [resetCode, expiryTime, email],
      (err) => {
        if (err) return res.status(500).json({ message: 'Kod kaydedilemedi' });

        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER, // buraya gmail adresini yaz
            pass: process.env.EMAIL_PASS      // gmail uygulama şifreni yaz
          }
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Şifre Sıfırlama Kodu',
          text: `Şifre sıfırlama kodunuz: ${resetCode}`
        };

        transporter.sendMail(mailOptions, (error, info) => {
          if (error) return res.status(500).json({ message: 'Mail gönderilemedi', error });
          res.json({ message: 'Kod başarıyla gönderildi' });
        });
      }
    );
  });
});

// Şifre sıfırlama kodu doğrulama ve yeni şifre belirleme
app.post('/auth/reset-password', async (req, res) => {
  const { email, resetCode, newPassword } = req.body;

  if (!email || !resetCode || !newPassword) {
    return res.status(400).json({ message: 'Email, kod ve yeni şifre gereklidir.' });
  }

  const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({ message: 'Yeni şifre en az 8 karakter, 1 büyük harf ve 1 sayı içermeli.' });
  }

  connection.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
    if (err) return res.status(500).json({ message: 'Sunucu hatası' });
    if (results.length === 0) return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });

    const user = results[0];

    if (user.reset_code !== resetCode) {
      return res.status(400).json({ message: 'Geçersiz kod.' });
    }
    if (new Date(user.reset_code_expiry) < new Date()) {
      return res.status(400).json({ message: 'Kodun süresi dolmuş.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    connection.query(
      'UPDATE users SET password = ?, reset_code = NULL, reset_code_expiry = NULL WHERE email = ?',
      [hashedPassword, email],
      (err) => {
        if (err) return res.status(500).json({ message: 'Şifre güncellenirken hata oluştu.' });
        res.json({ message: 'Şifre başarıyla güncellendi.' });
      }
    );
  });
});

// Tüm kullanıcıları listele (admin)
app.get('/users', verifyToken, authorizeRoles('admin'), (req, res) => {
  const query = 'SELECT id, username, email, role, account_status FROM users';
  connection.query(query, (err, results) => {
    if (err) {
      console.error('Kullanıcı listeleme hatası:', err);
      return res.status(500).json({ message: 'Veritabanı hatası' });
    }
    res.json(results);
  });
});

// Tek kullanıcıyı görüntüle (admin ve kendisi)
app.get('/users/:id', verifyToken, (req, res) => {
  const userId = parseInt(req.params.id);

  if (req.user.role !== 'admin' && req.user.id !== userId) {
    return res.status(403).json({ message: 'Bu kullanıcıyı görüntülemek için yetkiniz yok.' });
  }

  const query = 'SELECT id, username, email, role, account_status FROM users WHERE id = ?';
  connection.query(query, [userId], (err, results) => {
    if (err) {
      console.error('Kullanıcı sorgu hatası:', err);
      return res.status(500).json({ message: 'Veritabanı hatası' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    res.json(results[0]);
  });
});

// Kullanıcıyı güncelle (admin ve kendisi)
app.put('/users/:id', verifyToken, (req, res) => {
  const userId = parseInt(req.params.id);
  const { username, email, role, account_status } = req.body;

  if (req.user.role !== 'admin' && req.user.id !== userId) {
    return res.status(403).json({ message: 'Bu kullanıcıyı güncellemek için yetkiniz yok.' });
  }

  if (req.user.role !== 'admin') {
    if (role || account_status) {
      return res.status(403).json({ message: 'Role veya hesap durumu değiştirme yetkiniz yok.' });
    }
  }

  if (!username || !email) {
    return res.status(400).json({ message: 'Username ve email zorunludur.' });
  }

  let updateQuery = '';
  let params = [];

  if (req.user.role === 'admin') {
    updateQuery = 'UPDATE users SET username = ?, email = ?, role = ?, account_status = ? WHERE id = ?';
    params = [username, email, role, account_status, userId];
  } else {
    updateQuery = 'UPDATE users SET username = ?, email = ? WHERE id = ?';
    params = [username, email, userId];
  }

  connection.query(updateQuery, params, (err, result) => {
    if (err) {
      console.error('Güncelleme hatası:', err);
      return res.status(500).json({ message: 'Güncelleme sırasında hata oluştu.', error: err.message });
    }
    res.json({ message: 'Kullanıcı başarıyla güncellendi.' });
  });
});

// Şifre değiştirme
app.put('/users/:id/password', verifyToken, async (req, res) => {
  const userId = parseInt(req.params.id);

  if (req.user.role !== 'admin' && req.user.id !== userId) {
    return res.status(403).json({ message: 'Şifre değiştirmek için yetkiniz yok.' });
  }

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Mevcut şifre ve yeni şifre gereklidir.' });
  }

  const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({ message: 'Yeni şifre en az 8 karakter, 1 büyük harf ve 1 sayı içermeli.' });
  }

  const query = 'SELECT * FROM users WHERE id = ?';
  connection.query(query, [userId], async (err, results) => {
    if (err) return res.status(500).json({ message: 'Veritabanı hatası.' });
    if (results.length === 0) return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });

    const user = results[0];

    if (req.user.role !== 'admin') {
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) return res.status(401).json({ message: 'Mevcut şifre hatalı.' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    const updateQuery = 'UPDATE users SET password = ? WHERE id = ?';
    connection.query(updateQuery, [hashedNewPassword, userId], (err, result) => {
      if (err) return res.status(500).json({ message: 'Şifre güncellenirken hata oluştu.' });
      res.json({ message: 'Şifre başarıyla güncellendi.' });
    });
  });
});

// Kullanıcı sil (admin)
app.delete('/users/:id', verifyToken, authorizeRoles('admin'), (req, res) => {
  const userId = parseInt(req.params.id);

  const deleteQuery = 'DELETE FROM users WHERE id = ?';
  connection.query(deleteQuery, [userId], (err, result) => {
    if (err) {
      console.error('Silme Hatası:', err);
      return res.status(500).json({ message: 'Kullanıcı silinirken hata oluştu.' });
    }
    res.json({ message: 'Kullanıcı silindi.' });
  });
});

// Sunucuyu başlat
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ Sunucu ${PORT} portunda çalışıyor.`);
});


