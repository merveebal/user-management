import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import bookRoutes from './routes/bookRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { db } from './config/db.js';

const app = express();

app.use(express.json());

// Route ekleme
app.use('/api', bookRoutes);
app.use('/api/users', userRoutes);

const PORT = process.env.PORT || 3000;

// DB testi
async function testDB() {
  try {
    const [rows] = await db.query('SELECT NOW() AS now');
    console.log('✅ DB bağlantısı başarılı! Sunucu saati:', rows[0].now);
  } catch (err) {
    console.error('❌ DB bağlantısı hatası:', err);
    process.exit(1);
  }
}

testDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
});
