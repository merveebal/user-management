import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import bookRoutes from './routes/bookRoutes.js';
import userRoutes from './routes/userRoutes.js';
import authRoutes from './routes/authRoutes.js';

import { db } from './config/db.js';  // default import

const app = express();
app.use(express.json());

//  Route eklemesi
const routes = {
  '/books': bookRoutes,
  '/users': userRoutes,
  '/auth': authRoutes
};

for (const path in routes) {
  app.use(`/api${path}`, routes[path]);
}

const PORT = process.env.PORT || 3000;

//  DB testi
async function testDB() {
  try {
    const [rows] = await db.query('SELECT NOW() AS now');
    console.log('DB bağlantısı başarılı! Sunucu saati:', rows[0].now);
  } catch (err) {
    console.error('DB bağlantısı hatası:', err);
    process.exit(1);
  }
}

//  Sunucu başlat
testDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
