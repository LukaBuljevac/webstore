const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'techshop',        // <-- MORA biti 'techshop', NE 'root'
  password: 'techshop123', // <-- MORA biti 'techshop123'
  database: 'tech_shop',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;