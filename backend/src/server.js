require("dotenv").config();
const app = require("./app");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET no está configurada (mínimo 32 caracteres). Revisa tu archivo .env");
  process.exit(1);
}

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Servidor CPC funcionando en http://localhost:${PORT}`);
});
