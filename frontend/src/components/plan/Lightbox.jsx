import { asset } from "../../utils/format";
// Visor de fotos del plan. `index === null` significa cerrado.
export default function Lightbox({ photos, index, name, onChange, onClose }) {
  const open = index !== null;
  const go = (step) => onChange((index + step + photos.length) % photos.length);
  return (
    <div
      className="vj-lightbox"
      id="vjLightbox"
      hidden={!open}
      role="dialog"
      aria-modal="true"
      aria-label="Galería de fotos"
    >
      <button
        type="button"
        className="vj-lb-close"
        aria-label="Cerrar"
        onClick={onClose}
      >
        <i className="ti ti-x" aria-hidden="true"></i>
      </button>
      <button
        type="button"
        className="vj-lb-nav vj-lb-prev"
        aria-label="Foto anterior"
        onClick={() => go(-1)}
      >
        <i className="ti ti-chevron-left" aria-hidden="true"></i>
      </button>
      <figure>
        <img
          src={open ? asset(photos[index]) : undefined}
          alt={open ? name : ""}
        />
        <figcaption>{open ? `${index + 1} / ${photos.length}` : ""}</figcaption>
      </figure>
      <button
        type="button"
        className="vj-lb-nav vj-lb-next"
        aria-label="Foto siguiente"
        onClick={() => go(1)}
      >
        <i className="ti ti-chevron-right" aria-hidden="true"></i>
      </button>
    </div>
  );
}
