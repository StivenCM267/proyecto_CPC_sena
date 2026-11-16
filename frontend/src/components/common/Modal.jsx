import { useEffect, useRef } from "react";
export default function Modal({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current,
      previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="cpc-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={title}
    >
      <button
        className="cpc-dialog-close"
        onClick={onClose}
        aria-label="Cerrar"
      >
        ×
      </button>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
