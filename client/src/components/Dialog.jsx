import { useEffect } from "react";
import { X } from "lucide-react";

export default function Dialog({
  title,
  subtitle,
  onClose,
  children,
  wide = false
}) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        aria-labelledby="dialog-title"
        aria-modal="true"
        className={`modal${wide ? " modal-wide" : ""}`}
        role="dialog"
      >
        <header className="modal-header">
          <div>
            <h2 id="dialog-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog">
            <X size={16} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
