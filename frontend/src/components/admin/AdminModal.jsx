// Ventana modal del panel (formulario de registro o detalle de venta).
export default function AdminModal({ title, large, onClose, children }) {
  return (
    <div
      className="modal-overlay show"
      id="modalOverlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={"modal-box" + (large ? " modal-box--lg" : "")}>
        <div className="modal-header">
          <h3 id="modalTitle">{title}</h3>
          <button className="modal-close" aria-label="Cerrar" onClick={onClose}>
            <i className="ti ti-x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
