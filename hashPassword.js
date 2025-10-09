// hashPassword.js
const bcrypt = require('bcrypt');

const password = 'Password1'; 

bcrypt.hash(password, 10, (err, hash) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log('Hashed password:', hash);
});