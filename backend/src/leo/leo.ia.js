// Conexión con una IA GRATUITA mediante el formato "OpenAI-compatible" (lo hablan Groq, Google Gemini,
// OpenRouter, etc.). Se configura solo con variables de entorno (.env). Si no hay clave, o si el
// proveedor falla / se queda sin cuota, devuelve null y Leo responde con sus reglas: nunca se cae.
const TIEMPO_MAXIMO_MS = 12000;
const MAX_RESPUESTA = 900; // caracteres

const configurada = () => Boolean(process.env.LEO_IA_URL && process.env.LEO_IA_KEY && process.env.LEO_IA_MODEL);

async function preguntarIA({ sistema, historial, mensaje }) {
  if (!configurada()) return null;

  const mensajes = [
    { role: "system", content: sistema },
    ...historial.slice(-6).map((t) => ({ role: t.rol === "bot" ? "assistant" : "user", content: t.texto.slice(0, 600) })),
    { role: "user", content: mensaje }
  ];

  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);
  try {
    const r = await fetch(process.env.LEO_IA_URL, {
      method: "POST",
      signal: control.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LEO_IA_KEY}` },
      body: JSON.stringify({ model: process.env.LEO_IA_MODEL, messages: mensajes, temperature: 0.3, max_tokens: 400 })
    });
    if (!r.ok) {
      console.error("Leo IA: el proveedor respondió", r.status);
      return null;
    }
    const datos = await r.json();
    const texto = datos?.choices?.[0]?.message?.content;
    if (typeof texto !== "string" || !texto.trim()) return null;
    return texto.trim().slice(0, MAX_RESPUESTA);
  } catch (error) {
    console.error("Leo IA falló:", error.name === "AbortError" ? "tiempo agotado" : error.message);
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

module.exports = { preguntarIA, configurada };
