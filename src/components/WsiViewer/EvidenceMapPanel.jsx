import { useCallback, useEffect, useState } from 'react';
import { evidenceService } from '../../services/evidenceService';
import './EvidenceMapPanel.css';

const REVIEW_ACTIONS = ['Accept', 'Reject', 'Correct'];

export default function EvidenceMapPanel({
  slideId,
  onFindingsChange,
  onError,
  showOverlay = true,
  onToggleOverlay,
}) {
  const [loading, setLoading] = useState(false);
  const [projecting, setProjecting] = useState(false);
  const [fusing, setFusing] = useState(false);
  const [evidence, setEvidence] = useState(null);
  const [fusionRuns, setFusionRuns] = useState([]);
  const [latestRun, setLatestRun] = useState(null);
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [correctingId, setCorrectingId] = useState(null);
  const [correctionReason, setCorrectionReason] = useState('');

  const load = useCallback(async (signal) => {
    if (!slideId) return;
    setLoading(true);
    try {
      const [list, runs] = await Promise.all([
        evidenceService.list(slideId, { limit: 200 }, signal),
        evidenceService.fusionRuns(slideId, signal).catch(() => ({ runs: [] })),
      ]);
      setEvidence(list);
      setFusionRuns(runs?.runs || []);
      onFindingsChange?.(list?.items || []);
      const newest = (runs?.runs || [])[0];
      if (newest?.id) {
        const detail = await evidenceService.fusionRun(newest.id, signal).catch(() => null);
        setLatestRun(detail);
      } else {
        setLatestRun(null);
      }
    } catch (error) {
      if (error.name !== 'AbortError') onError?.(error.message || 'Could not load Evidence Map.');
    } finally {
      setLoading(false);
    }
  }, [slideId, onFindingsChange, onError]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const project = async () => {
    setProjecting(true);
    try {
      await evidenceService.project(slideId);
      await load();
    } catch (error) {
      onError?.(error.message || 'Projection failed.');
    } finally {
      setProjecting(false);
    }
  };

  const runFusion = async () => {
    setFusing(true);
    try {
      const run = await evidenceService.startFusion(slideId, {});
      setLatestRun(run);
      await load();
    } catch (error) {
      onError?.(error.message || 'Fusion run failed.');
    } finally {
      setFusing(false);
    }
  };

  const review = async (findingId, action, reason = null) => {
    setBusyId(findingId);
    try {
      await evidenceService.review(findingId, {
        action,
        reason: action === 'Correct' ? (reason || 'Pathologist correction') : reason,
        correction: action === 'Correct' ? { note: reason || 'Corrected by pathologist' } : null,
      });
      setCorrectingId(null);
      setCorrectionReason('');
      await load();
    } catch (error) {
      onError?.(error.message || 'Review failed.');
    } finally {
      setBusyId(null);
    }
  };

  const items = (evidence?.items || []).filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'unreviewed') return item.review_status === 'Unreviewed';
    if (filter === 'verified') return item.report_eligible || ['Accepted', 'Corrected'].includes(item.review_status);
    return item.review_status === filter;
  });

  return (
    <section className="evidence-map-panel" aria-label="Evidence Map">
      <div className="annotation-panel-heading">
        <div>
          <h3>Evidence Map</h3>
          <span>{evidence?.total ?? 0} findings</span>
        </div>
        <div className="evidence-map-panel__actions">
          {onToggleOverlay && (
            <button type="button" className="btn-control-secondary" onClick={onToggleOverlay}>
              {showOverlay ? 'Hide' : 'Show'}
            </button>
          )}
          <button type="button" className="btn-control-secondary" onClick={project} disabled={projecting || loading}>
            {projecting ? 'Projecting…' : 'Project'}
          </button>
          <button type="button" className="btn-control-secondary" onClick={runFusion} disabled={fusing || loading}>
            {fusing ? 'Fusing…' : 'Run fusion'}
          </button>
        </div>
      </div>

      <p className="evidence-map-panel__disclaimer">
        Research use only. Accept or Correct findings before they appear in an AI report draft.
      </p>

      <div className="evidence-map-panel__filters">
        {['all', 'unreviewed', 'verified', 'Accepted', 'Rejected', 'Corrected'].map((value) => (
          <button
            key={value}
            type="button"
            className={filter === value ? 'is-active' : ''}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </div>

      {loading && !evidence ? <p className="annotation-empty">Loading evidence…</p> : null}
      {!loading && !items.length ? <p className="annotation-empty">No evidence yet. Run AI analysis, then Project.</p> : null}

      <ul className="evidence-map-panel__list">
        {items.map((item) => (
          <li key={item.id} className={`evidence-map-panel__item status-${String(item.review_status || '').toLowerCase()}`}>
            <div className="evidence-map-panel__item-head">
              <strong>{item.label || item.finding_type || item.feature_code}</strong>
              <span>{item.review_status}</span>
            </div>
            <small>
              {item.feature_code || item.model_name}
              {item.score != null ? ` · score ${(Number(item.score) * 100).toFixed(1)}%` : ''}
              {item.report_eligible ? ' · report-eligible' : ''}
            </small>
            <div className="evidence-map-panel__item-actions">
              {REVIEW_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  className="btn-control-secondary"
                  disabled={busyId === item.id}
                  onClick={() => {
                    if (action === 'Correct') {
                      setCorrectingId(item.id);
                      return;
                    }
                    review(item.id, action);
                  }}
                >
                  {action}
                </button>
              ))}
            </div>
            {correctingId === item.id && (
              <form
                className="evidence-map-panel__correct"
                onSubmit={(event) => {
                  event.preventDefault();
                  review(item.id, 'Correct', correctionReason.trim() || 'Pathologist correction');
                }}
              >
                <input
                  value={correctionReason}
                  onChange={(event) => setCorrectionReason(event.target.value)}
                  placeholder="Correction note (required)"
                  required
                />
                <button type="submit" className="btn-control-secondary" disabled={busyId === item.id}>Save</button>
                <button type="button" className="btn-control-secondary" onClick={() => setCorrectingId(null)}>Cancel</button>
              </form>
            )}
          </li>
        ))}
      </ul>

      {latestRun && (
        <div className="evidence-map-panel__fusion">
          <div className="annotation-panel-heading">
            <div>
              <h3>Latest fusion</h3>
              <span>{latestRun.group_count ?? latestRun.groups?.length ?? 0} groups</span>
            </div>
          </div>
          <small>
            Run #{latestRun.id}
            {latestRun.summary?.by_classification
              ? ` · ${Object.entries(latestRun.summary.by_classification).map(([key, count]) => `${key}: ${count}`).join(', ')}`
              : ''}
          </small>
          <ul className="evidence-map-panel__groups">
            {(latestRun.groups || []).slice(0, 12).map((group) => (
              <li key={group.id}>
                <strong>{group.classification}</strong>
                <span>{group.member_count} members</span>
                {group.rationale ? <small>{group.rationale}</small> : null}
              </li>
            ))}
          </ul>
          {fusionRuns.length > 1 ? <small>{fusionRuns.length} fusion runs on this slide</small> : null}
        </div>
      )}
    </section>
  );
}
