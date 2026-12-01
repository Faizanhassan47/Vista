/** Shared AI / QC job progress strip for pathology and radiology panels. */
export default function AiJobStatus({
  label = 'Job',
  status,
  progress,
  error,
  onCancel,
  cancelling = false,
}) {
  if (!status && !error) return null;
  const pct = progress?.percentage ?? progress?.percent;
  const stage = progress?.stage || progress?.message;
  return (
    <div className="ai-job-status" role="status">
      <div className="ai-job-status__row">
        <strong>{label}</strong>
        <span>{status || 'unknown'}</span>
        {onCancel && status && !['completed', 'failed', 'cancelled', 'canceled'].includes(String(status).toLowerCase()) && (
          <button type="button" className="btn-control-secondary" onClick={onCancel} disabled={cancelling}>
            {cancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
      {(stage || pct != null) && (
        <small>
          {stage || 'Working'}
          {pct != null ? ` · ${pct}%` : ''}
        </small>
      )}
      {error ? <p className="ai-job-status__error" role="alert">{error}</p> : null}
    </div>
  );
}
