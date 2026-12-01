import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiFetch } from '../../api';
import { API_BASE_URL } from '../../config';

export function XrayPanel({ slide, index = 0 }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const scores = result?.scores ? Object.entries(result.scores).sort((a, b) => b[1] - a[1]) : [];

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await apiFetch(`${API_BASE_URL}/api/ai/xray/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slide_id: slide.id, index }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.detail || 'Chest X-ray analysis failed');
      setResult(body);
    } catch (err) {
      setError(err.message || 'Chest X-ray analysis failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ai-feature-selector">
      <p className="ai-feature-selector__description">Experimental chest X-ray scores. These are not a diagnosis and are not for clinical use.</p>
      <div className="ai-actions">
        <button type="button" className="ai-action-btn" disabled={busy} onClick={run}>
          {busy ? 'Analyzing radiograph…' : 'Analyze this radiograph'}
        </button>
      </div>
      {busy && <div className="ai-progress-card" role="status"><Loader2 size={13} className="spin" aria-hidden="true" /> Running DenseNet-121 on CPU…</div>}
      {error && <p className="imaging-note imaging-note--error">{error}</p>}
      {result && (
        <>
          <p className="ai-panel-subtitle">{result.weights} · {result.device} · {result.inference_seconds}s</p>
          {scores.map(([name, score]) => (
            <p key={name} className="ai-panel-subtitle">{name}: {Number(score).toFixed(4)}</p>
          ))}
          <p className="ai-feature-selector__description">{result.disclaimer}</p>
        </>
      )}
    </div>
  );
}
