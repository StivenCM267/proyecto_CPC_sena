const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const pool = require("./config/db");
const authRoutes = require("./auth/auth.routes");
const usuariosAdminRoutes = require("./admin/usuarios.routes");
const catalogosRoutes = require("./catalogos/catalogos.routes");
const catalogoPublicoRoutes = require("./catalogos/publico.routes");
const uploadsRoutes = require("./uploads/uploads.routes");
const cotizacionesRoutes = require("./cotizaciones/cotizaciones.routes");
const ventasRoutes = require("./ventas/ventas.routes");
const contactoRoutes = require("./contacto/contacto.routes");
const leoRoutes = require("./leo/leo.routes");
const pagosRoutes = require("./pagos/pagos.routes");
const { documentacion } = require("./docs/swagger");

const app = express();

// Detrás de un proxy (producción) hay que activarlo para que el límite de intentos vea la IP real
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

app.use(helmet());

const origenesPermitidos = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: origenesPermitidos,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "10kb" }));

// Documentación interactiva (Swagger UI en /api/docs) y especificación OpenAPI (/api/openapi.json).
// Se omite en producción salvo DOCS_ENABLED=true.
app.use("/api", documentacion());

app.use("/api/auth", authRoutes);
app.use("/api/admin/usuarios", usuariosAdminRoutes);
app.use("/api/admin/catalogos", catalogosRoutes);
app.use("/api/admin/uploads", uploadsRoutes); // firma para subir imágenes a Cloudinary
app.use("/api/catalogo", catalogoPublicoRoutes);
app.use("/api/cotizaciones", cotizacionesRoutes);
app.use("/api/leo", leoRoutes); // asistente virtual Leo (pública, con límite de mensajes)
app.use("/api/pagos", pagosRoutes);
// Cotizaciones guardadas, ventas, portal y boletas (cada ruta define su propia seguridad)
app.use("/api", ventasRoutes);
app.use("/api", contactoRoutes);

app.get("/api", (req, res) => {
  res.status(200).json({ mensaje: "API Caminantes por Colombia funcionando" });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const [filas] = await pool.query("SELECT DATABASE() AS baseDatos");
    res.status(200).json({
      mensaje: "Conexión exitosa con MySQL",
      baseDatos: filas[0].baseDatos
    });
  } catch (error) {
    console.error("Error de conexión", error.message);
    res.status(500).json({ mensaje: "No se pudo conectar con MySQL" });
  }
});

// Ruta inexistente
app.use((req, res) => {
  res.status(404).json({ mensaje: "Ruta no encontrada" });
});

// JSON mal formado u otros errores no controlados
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ mensaje: "El cuerpo de la solicitud no es un JSON válido" });
  }
  console.error("Error no controlado:", error.message);
  res.status(500).json({ mensaje: "Error interno del servidor" });
});

module.exports = app;
