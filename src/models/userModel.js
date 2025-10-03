// models/userModel.js
import { db } from '../config/db.js';

export const UserModel = {
  // Kullanıcı oluştur
  async create({ username, email, password, role }) {
    const [result] = await db.query(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, password, role || 'user']
    );
    return result.insertId;
  },

  // Email veya username ile kullanıcı bul
  async findByEmailOrUsername(email, username) {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [email, username]
    );
    return rows;
  },

  // Login için kullanıcı getir
  async findForLogin(username, email) {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [username, email]
    );
    return rows;
  },

  // Profil için kullanıcı getir
  async getProfile(id) {
    const [rows] = await db.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0];
  },

  // Tüm kullanıcıları getir
  async getAll() {
    const [rows] = await db.query(
      'SELECT id, username, email, role, created_at FROM users'
    );
    return rows;
  },

  // Kullanıcı bilgilerini güncelle
  async update(id, data) {
    const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
    const values = Object.values(data);
    const [result] = await db.query(
      `UPDATE users SET ${fields} WHERE id = ?`,
      [...values, id]
    );
    return result;
  },

  // Kullanıcıyı sil
  async delete(id) {
    const [result] = await db.query(
      'DELETE FROM users WHERE id = ?',
      [id]
    );
    return result;
  }
};
