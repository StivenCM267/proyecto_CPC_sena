import { useRef, useState } from "react";
import { subirImagen } from "../../services/uploadService";
import { asset } from "../../utils/format";

const ACEPTA = "image/jpeg,image/png,image/webp";

// Una imagen o varias. El valor viaja en un campo oculto con el mismo `name` que usaba el campo de texto,
// así AdminPage lo lee con FormData igual que antes. Los <input type="file"> NO llevan name: el archivo
// nunca se envía a la API, solo la URL que devuelve Cloudinary.
function Miniatura({ url, alt }) {
  const [roto, setRoto] = useState(false);
  return roto ? (
    <div className="img-upload-thumb img-upload-thumb--rota" title={url}>
      <i className="ti ti-photo-off" />
    </div>
  ) : (
    <img
      className="img-upload-thumb"
      src={asset(url)}
      alt={alt}
      onError={() => setRoto(true)}
    />
  );
}

export function ImageField({ id, name, value }) {
  const [url, setUrl] = useState(value || "");
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const archivo = useRef(null);

  async function elegir(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;
    setError("");
    setSubiendo(true);
    try {
      setUrl(await subirImagen(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="img-upload" data-uploading={subiendo ? "true" : undefined}>
      <input type="hidden" name={name} value={url} readOnly />
      {url && <Miniatura key={url} url={url} alt="Vista previa" />}
      <div className="img-upload-actions">
        <input
          ref={archivo}
          id={id}
          type="file"
          accept={ACEPTA}
          className="img-upload-file"
          onChange={elegir}
          disabled={subiendo}
        />
        <button
          type="button"
          className="img-upload-btn"
          disabled={subiendo}
          onClick={() => archivo.current?.click()}
        >
          <i className={subiendo ? "ti ti-loader-2 img-upload-spin" : "ti ti-upload"} />{" "}
          {subiendo ? "Subiendo…" : url ? "Cambiar imagen" : "Seleccionar archivo"}
        </button>
        {url && !subiendo && (
          <button
            type="button"
            className="img-upload-btn img-upload-btn--ghost"
            onClick={() => setUrl("")}
          >
            Quitar
          </button>
        )}
      </div>
      {error && (
        <div className="img-upload-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

export function GalleryField({ id, name, value }) {
  const [urls, setUrls] = useState(
    String(value || "").split("\n").map((s) => s.trim()).filter(Boolean),
  );
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const archivo = useRef(null);

  async function elegir(e) {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    setError("");
    setSubiendo(true);
    const fallidas = [];
    for (const file of files) {
      try {
        const nueva = await subirImagen(file);
        setUrls((actual) => [...actual, nueva]);
      } catch (err) {
        fallidas.push(`${file.name}: ${err.message}`);
      }
    }
    if (fallidas.length) setError(fallidas.join(" · "));
    setSubiendo(false);
  }
  const mover = (i, delta) =>
    setUrls((actual) => {
      const copia = [...actual];
      [copia[i], copia[i + delta]] = [copia[i + delta], copia[i]];
      return copia;
    });

  return (
    <div className="img-upload" data-uploading={subiendo ? "true" : undefined}>
      <textarea hidden readOnly name={name} value={urls.join("\n")} />
      {urls.length > 0 && (
        <div className="img-gallery">
          {urls.map((u, i) => (
            <div className="img-gallery-item" key={u + i}>
              <Miniatura url={u} alt={`Foto ${i + 1}`} />
              <div className="img-gallery-tools">
                <button
                  type="button"
                  aria-label="Mover antes"
                  disabled={i === 0}
                  onClick={() => mover(i, -1)}
                >
                  <i className="ti ti-chevron-left" />
                </button>
                <button
                  type="button"
                  aria-label="Quitar foto"
                  onClick={() => setUrls((a) => a.filter((_, j) => j !== i))}
                >
                  <i className="ti ti-x" />
                </button>
                <button
                  type="button"
                  aria-label="Mover después"
                  disabled={i === urls.length - 1}
                  onClick={() => mover(i, 1)}
                >
                  <i className="ti ti-chevron-right" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="img-upload-actions">
        <input
          ref={archivo}
          id={id}
          type="file"
          accept={ACEPTA}
          multiple
          className="img-upload-file"
          onChange={elegir}
          disabled={subiendo}
        />
        <button
          type="button"
          className="img-upload-btn"
          disabled={subiendo}
          onClick={() => archivo.current?.click()}
        >
          <i className={subiendo ? "ti ti-loader-2 img-upload-spin" : "ti ti-photo-plus"} />{" "}
          {subiendo ? "Subiendo…" : "Agregar fotos"}
        </button>
      </div>
      {error && (
        <div className="img-upload-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
