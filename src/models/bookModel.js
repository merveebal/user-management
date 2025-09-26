import { db } from '../config/db.js';

console.log("📦 bookModel.js yüklendi");

export const BookModel = {
  async create(book) {
    console.log("💾 [Model] create çalıştı:", book);
    const [result] = await db.query(
      'INSERT INTO books (title, author, published_year) VALUES (?, ?, ?)',
      [book.title, book.author, book.published_year]
    );
    return result;
  },

  async findAll() {
    console.log("💾 [Model] findAll çalıştı");
    const [rows] = await db.query('SELECT * FROM books');
    return rows;
  },

  async findById(id) {
    console.log("💾 [Model] findById çalıştı:", id);
    const [rows] = await db.query('SELECT * FROM books WHERE id = ?', [id]);
    return rows[0];
  },

  async update(id, book) {
    console.log("💾 [Model] update çalıştı:", id, book);
    const [result] = await db.query(
      'UPDATE books SET title = ?, author = ?, published_year = ? WHERE id = ?',
      [book.title, book.author, book.published_year, id]
    );
    return result;
  },

  async delete(id) {
    console.log("💾 [Model] delete çalıştı:", id);
    const [result] = await db.query('DELETE FROM books WHERE id = ?', [id]);
    return result;
  }
};
