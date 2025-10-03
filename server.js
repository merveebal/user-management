import 'dotenv/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import { successMessage, errorMessage } from './src/utils/helpers.js';
import connection from './db.js';

// Routes
import authRoutes from './routes/authRoutes.js';

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET;

// JWT doğrulama middleware
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json(errorMessage('Token bulunamadı.'));

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json(errorMessage('Token geçersiz veya süresi dolmuş.'));
    req.user = user;
    next();
  });
}

// Rol bazlı yetkilendirme middleware
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json(errorMessage('Yetkilendirme hatası.'));
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json(errorMessage('Bu işlemi yapmak için yetkiniz yok.'));
    }
    next();
  };
}

// Router bağlama
app.use('/auth', authRoutes);

// ------------------ Kullanıcı CRUD ------------------
app.get('/users', verifyToken, authorizeRoles('admin'), (req, res) => {
  connection.query('SELECT id, username, email, role, account_status FROM users', (err, results) => {
    if (err) return res.status(500).json(errorMessage('Veritabanı hatası', err));
    res.json(successMessage('Kullanıcılar listelendi', results));
  });
});

// (diğer CRUD işlemleri aynı kalıyor)

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
