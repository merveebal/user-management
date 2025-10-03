// src/middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import { errorMessage } from '../utils/helpers.js';

const JWT_SECRET = process.env.JWT_SECRET;

// Token doğrulama middleware
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json(errorMessage('Token bulunamadı.'));

  const token = authHeader.split(' ')[1];
  if (!token) return res.status(401).json(errorMessage('Token bulunamadı.'));

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // id ve role burada
    next();
  } catch (err) {
    return res.status(403).json(errorMessage('Token geçersiz veya süresi dolmuş.'));
  }
};

// Rol kontrolü middleware
export const authorizeRoles = (roles = []) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json(errorMessage('Yetkisiz erişim'));
  }
  next();
};
