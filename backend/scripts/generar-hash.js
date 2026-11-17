// Uso: node scripts/generar-hash.js "MiContraseña"
// Imprime un hash argon2id para pegarlo en la columna contrasena_usuario.
const argon2 = require("argon2");

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Uso: node scripts/generar-hash.js "contraseña de mínimo 8 caracteres"');
  process.exit(1);
}
argon2.hash(password, { type: argon2.argon2id }).then(console.log);
