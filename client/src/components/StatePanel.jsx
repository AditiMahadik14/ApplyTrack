import { AlertCircle, RefreshCw } from "lucide-react";

export function ErrorPanel({ message, onRetry }) {
  return (
    <div className="state-panel state-error" role="alert">
      <span className="state-icon"><AlertCircle size={20} /></span>
      <div>
        <strong>We couldn&apos;t load your data</strong>
        <p>{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="button button-secondary button-small" onClick={onRetry}>
          <RefreshCw size={15} /> Try again
        </button>
      )}
    </div>
  );
}

export function LoadingRows({ rows = 4 }) {
  return (
    <div className="loading-list" aria-label="Loading" role="status">
      {Array.from({ length: rows }, (_, index) => (
        <div className="loading-row" key={index}>
          <span className="skeleton skeleton-avatar" />
          <span className="skeleton skeleton-line" />
          <span className="skeleton skeleton-pill" />
        </div>
      ))}
    </div>
  );
}
