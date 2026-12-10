'use client';

export function OfflineRetry() {
  return (
    <button
      type="button"
      className="btn gold"
      onClick={() => window.location.reload()}
    >
      Try again ↻
    </button>
  );
}
