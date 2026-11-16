import { asset } from "../../utils/format";
// Galería: 1 foto grande + hasta 4 miniaturas; al hacer clic abre el visor.
export default function PlanGallery({ photos, name, onOpen }) {
  const extra = Math.max(photos.length - 5, 0);
  return (
    <div className={"vj-gallery vj-gallery--" + Math.min(photos.length, 5)}>
      <button
        type="button"
        className="vj-gal-item vj-gal-main"
        aria-label={`Ver foto 1 de ${photos.length}`}
        onClick={() => onOpen(0)}
      >
        <img src={asset(photos[0])} alt={name} />
      </button>
      {photos.slice(1, 5).map((photo, i) => (
        <button
          key={i}
          type="button"
          className="vj-gal-item"
          aria-label={`Ver foto ${i + 2} de ${photos.length}`}
          onClick={() => onOpen(i + 1)}
        >
          <img
            src={asset(photo)}
            alt={`${name} — foto ${i + 2}`}
            loading="lazy"
          />
          {i === 3 && extra > 0 && (
            <span className="vj-gal-more">+{extra}</span>
          )}
        </button>
      ))}
      {photos.length > 1 && (
        <button type="button" className="vj-gal-all" onClick={() => onOpen(0)}>
          Ver {photos.length} fotos
        </button>
      )}
    </div>
  );
}
