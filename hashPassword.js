// hashPassword.js
const bcrypt = require('bcrypt');

const password = 'Password1'; // Buraya istediğin şifreyi yaz

bcrypt.hash(password, 10, (err, hash) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log('Hashed password:', hash);
});