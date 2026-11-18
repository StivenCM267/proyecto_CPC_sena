const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,
  decimalNumbers: true, // los DECIMAL (precios) llegan como números, no como texto
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;
