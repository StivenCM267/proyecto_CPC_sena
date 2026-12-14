// Subida de imágenes a Cloudinary desde el panel.
// 1) El backend (con sesión y permiso) entrega una firma; 2) el navegador sube el archivo directo a Cloudinary.
// El API secret nunca llega al navegador. Devuelve la URL https de la imagen ya guardada.
import { api } from "./api.js";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];

export async function subirImagen(archivo) {
  if (!TIPOS.includes(archivo.type)) {
    throw new Error("Solo se permiten imágenes JPG, PNG o WEBP.");
  }
  const firma = await api("/admin/uploads/firma", { method: "POST" });
  if (archivo.size > firma.maxMb * 1024 * 1024) {
    throw new Error(`La imagen pesa demasiado: el máximo es ${firma.maxMb} MB.`);
  }

  const datos = new FormData();
  datos.append("file", archivo);
  datos.append("api_key", firma.apiKey);
  datos.append("timestamp", firma.timestamp);
  datos.append("signature", firma.signature);
  datos.append("folder", firma.folder);
  datos.append("allowed_formats", firma.allowedFormats);

  let respuesta;
  try {
    respuesta = await fetch(firma.uploadUrl, { method: "POST", body: datos });
  } catch {
    throw new Error("No se pudo conectar con Cloudinary. Revisa tu internet e inténtalo de nuevo.");
  }
  const resultado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !resultado.secure_url) {
    throw new Error(resultado.error?.message || "Cloudinary rechazó la imagen.");
  }
  return resultado.secure_url;
}
