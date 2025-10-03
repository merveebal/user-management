import mysql from 'mysql2/promise';

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '1234',
  database: 'kullanici_yonetim'
});

export default db;  // 
