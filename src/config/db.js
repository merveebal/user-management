import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
dotenv.config(); // EN ÜSTTE OLMALI

console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD);

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// ------------------------
// Bağlantıyı test eden fonksiyon
// ------------------------
export async function testConnection() {
  try {
    const connection = await db.getConnection(); // havuzdan bir bağlantı al
    console.log('✅ MySQL bağlantısı başarılı!');
    connection.release(); // 
  } catch (err) {
    console.error('❌ MySQL bağlantı hatası:', err.message);
  }
}

// Eğer bu dosyayı direkt çalıştırırsan testi çalıştır
if (import.meta.url === `file://${process.argv[1]}`) {
  testConnection();
}
