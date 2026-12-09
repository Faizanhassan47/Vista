import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Columns2, GitBranch, Hand, Maximize2, RotateCcw, Scan, SunMedium, ZoomIn, ZoomOut } from 'lucide-react';
import '../WsiViewer/AiAnalysisPanel.css';
import '../WsiViewer/WsiViewer.css';
import '../WsiViewer/ViewerToolbar.css';
import MedicalVolume3DViewer from './MedicalVolume3DViewer';
import RadiologyMprViewer from './RadiologyMprViewer';
import RadiologyAiPanel from './RadiologyAiPanel';
import { findHuTissuePreset, HU_TISSUE_PRESETS } from './huTissuePresets';
import Tabs from '../Tabs/Tabs';
import { apiFetch } from '../../api';
import { API_BASE_URL } from '../../config';

const PRESETS = {
  CT: { Lung: [-600, 1500], 'Soft tissue': [40, 400], Bone: [300, 1500] },
};
const INTENSITY_PRESETS = {
  'Lower third': 'lower',
  'Mid intensities': 'mid',
  'Upper third': 'upper',
};
const MIN_SCALE = 0.25;
const MAX_SCALE = 8;
const PLANE_MARKERS = {
  axial: { left: 'R', right: 'L', top: 'A', bottom: 'P' },
  coronal: { left: 'R', right: 'L', top: 'S', bottom: 'I' },
  sagittal: { left: 'A', right: 'P', top: 'S', bottom: 'I' },
};

function midCursor(counts) {
  return {
    axial: Math.floor(((counts?.axial || 1) - 1) / 2),
    coronal: Math.floor(((counts?.coronal || 1) - 1) / 2),
    sagittal: Math.floor(((counts?.sagittal || 1) - 1) / 2),
  };
}

<<<<<<< HEAD
function NeuroMriPanel({ slide, meta, viewMode, plane, index, mprCursor, result, busy, error, onRun, onVerified, onSegOverlay, onSegState }) {
  const [open, setOpen] = useState(true);
  const [feature, setFeature] = useState('neuromri');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const storedModality = String(meta?.calibration?.modality || '').toUpperCase();
  const dicomModality = slide?.file_type === 'dicom-stack' ? String(meta?.modality || '').toUpperCase() : '';
  const modality = storedModality || dicomModality;
  const isMr = modality === 'MR' || modality === 'MRI';
  const isCt = modality === 'CT';
  const needsMriVerification = slide?.file_type === 'nifti' && !isMr && !isCt;
  const isNifti = slide?.file_type === 'nifti';
  const activePlane = viewMode === '3d'
    ? 'axial'
    : (viewMode === 'mpr' ? (plane === '3d' ? 'axial' : plane) : (isNifti ? plane : 'axial'));
  const activeIndex = (viewMode === 'mpr' || viewMode === '3d') ? (mprCursor?.[activePlane] ?? index) : index;
  useEffect(() => {
    if (modality === 'CR' || modality === 'DX') setFeature('xray');
    else setFeature(isCt ? 'totalseg' : 'neuromri');
  }, [slide?.id, isCt, modality]);
  if (!meta) return null;
  const isXray = modality === 'CR' || modality === 'DX';
  const showModel = isMr;
  const scores = result?.class_scores ? Object.entries(result.class_scores).sort((a, b) => b[1] - a[1]) : [];
  return (
    <section className="ai-panel" aria-label="AI analysis">
      <div
        className="ai-panel-header"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && setOpen((value) => !value)}
      >
        <div className="ai-panel-header-left">
          <Activity size={15} aria-hidden="true" />
          <div>
            <p className="ai-panel-title">AI Analysis</p>
            {result && !result.stale && (
              <p className="ai-panel-subtitle">{result.predicted_class} · NeuroMRI EfficientNet-B0</p>
            )}
          </div>
        </div>
        <ChevronDown size={14} className={`ai-panel-chevron${open ? ' ai-panel-chevron--open' : ''}`} aria-hidden="true" />
      </div>
      {open && (
        <>
          <p className="ai-disclaimer" role="note">
            <AlertTriangle size={11} aria-hidden="true" /> Research Use Only — Not for Clinical Diagnosis
          </p>
          <div className="ai-feature-selector">
            <p className="ai-feature-selector__label">AI features on this study</p>
            <div className="ai-feature-list">
              {!isXray && (
              <div className={`ai-feature-list__item${feature === 'neuromri' ? ' is-selected' : ''}`}>
                <div>
                  <strong>NeuroMRI EfficientNet-B0</strong>
                  <span>{result && !result.stale ? 'Showing this slice' : 'Not run on this slice'}</span>
                  <p className="ai-feature-selector__description">Classifies one selected 2D brain MRI slice into 10 dataset categories.</p>
                </div>
                <div className="ai-feature-list__actions">
                  <button type="button" aria-pressed={feature === 'neuromri'} onClick={() => setFeature('neuromri')}>{feature === 'neuromri' ? 'Selected' : 'Use'}</button>
                </div>
              </div>
              )}
              <div className={`ai-feature-list__item${feature === 'xray' ? ' is-selected' : ''}`}>
                <div>
                  <strong>TorchXRayVision DenseNet-121</strong>
                  <span>Chest X-ray scores</span>
                  <p className="ai-feature-selector__description">Eighteen research scores for one PNG, JPG, or uncompressed CR/DX radiograph.</p>
                </div>
                <div className="ai-feature-list__actions">
                  <button type="button" aria-pressed={feature === 'xray'} onClick={() => setFeature('xray')}>{feature === 'xray' ? 'Selected' : 'Use'}</button>
                </div>
              </div>
              {!isXray && (
              <div className={`ai-feature-list__item${feature === 'totalseg' ? ' is-selected' : ''}`}>
                <div>
                  <strong>TotalSegmentator</strong>
                  <span>Anatomical segmentation</span>
                  <p className="ai-feature-selector__description">Segments supported CT and MRI anatomical structures on a verified volume.</p>
                </div>
                <div className="ai-feature-list__actions">
                  <button type="button" aria-pressed={feature === 'totalseg'} onClick={() => setFeature('totalseg')}>{feature === 'totalseg' ? 'Selected' : 'Use'}</button>
                </div>
              </div>
              )}
            </div>
            <p className="ai-feature-selector__description">Choose one model. Scores and masks are research outputs, not a diagnosis.</p>
          </div>
          {feature === 'xray' ? (
            <XrayPanel slide={slide} index={activeIndex} />
          ) : feature === 'totalseg' ? (
            <TotalSegmentatorPanel
              embedded
              slide={slide}
              meta={meta}
              viewMode={viewMode}
              plane={activePlane}
              index={activeIndex}
              onOverlay={onSegOverlay}
              onState={onSegState}
            />
          ) : !showModel ? (
            needsMriVerification ? (
              <div className="ai-feature-selector">
                <p className="ai-feature-selector__description">This NIfTI volume has no verified MRI modality. NIfTI is a file format, not a modality, so classification stays off until an authorized user confirms the source is MRI. Intensities and the filename are not used as proof.</p>
                <div className="ai-actions">
                  <button type="button" className="ai-action-btn" disabled={verifying} onClick={async () => {
                    setVerifying(true);
                    setVerifyError('');
                    try {
                      const response = await apiFetch(`${API_BASE_URL}/api/ai/neuromri/verify-modality`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ slide_id: slide.id }),
                      });
                      const body = await response.json().catch(() => ({}));
                      if (!response.ok) throw new Error(body.detail || 'MRI verification was not saved');
                      onVerified?.(body);
                    } catch (err) {
                      setVerifyError(err.message || 'MRI verification was not saved');
                    } finally {
                      setVerifying(false);
                    }
                  }}>{verifying ? 'Saving MRI verification…' : 'Verify this study as MRI'}</button>
                </div>
                {verifyError && <p className="imaging-note imaging-note--error">{verifyError}</p>}
              </div>
            ) : (
              <p className="ai-feature-selector__description">NeuroMRI classifies brain MRI slices only. This study is {isCt ? 'CT' : (modality || 'not marked as MR')}, so the model stays off. CT viewing and HU tools are unchanged.</p>
            )
          ) : (
            <>
              {busy && (
                <div className="ai-progress-card" role="status">
                  <div className="ai-progress-header">
                    <div className="ai-progress-title-row">
                      <Loader2 size={13} className="spin ai-progress-spinner" aria-hidden="true" />
                      <span className="ai-progress-stage">Running NeuroMRI on the selected slice…</span>
                    </div>
                  </div>
                </div>
              )}
              {!busy && (
                <div className="ai-actions">
                  <button
                    type="button"
                    className="ai-action-btn"
                    onClick={() => onRun({ slide_id: slide.id, plane: activePlane, index: activeIndex, frame_index: 0 })}
                  >
                    Classify selected slice
                  </button>
                </div>
              )}
              {error && <p className="imaging-note imaging-note--error">{error}</p>}
              {result && (
                <div className="ai-feature-selector">
                  {result.stale && <p className="ai-feature-selector__description">This result is for a previous slice. Classify the current slice again.</p>}
                  <p className="ai-panel-subtitle">Predicted class: {result.predicted_class}</p>
                  <p className="ai-panel-subtitle">{result.model_version} · {result.source?.modality || 'MR'} · {result.source?.plane || 'frame'} {result.source?.slice_index ?? result.source?.frame_index}</p>
                  {scores.map(([name, score]) => (
                    <p key={name} className="ai-panel-subtitle">{name}: {Number(score).toFixed(4)}</p>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

=======
>>>>>>> 77694e9ac7373a189820ce95bdfe17d68d25d448
export default function RadiologyViewer({ slide, onError, activePanel = 'findings' }) {
  const shellRef = useRef(null);
  const stageRef = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [meta, setMeta] = useState(null);
  const [index, setIndex] = useState(0);
  const [plane, setPlane] = useState('axial');
  const [preset, setPreset] = useState('');
  const [wlCenter, setWlCenter] = useState(null);
  const [wlWidth, setWlWidth] = useState(null);
  const [wlCenterInput, setWlCenterInput] = useState('');
  const [wlWidthInput, setWlWidthInput] = useState('');
  const [url, setUrl] = useState('');
  const [frameError, setFrameError] = useState('');
  const [viewMode, setViewMode] = useState('2d');
  const [panelOpen, setPanelOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState(activePanel === 'ai' ? 'ai' : 'findings');
  const [tool, setTool] = useState('zoom');
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [fitSize, setFitSize] = useState({ w: 0, h: 0 });
  const drag = useRef(null);
  const wlDrag = useRef(null);
  const wlTimer = useRef(null);
  const toolRef = useRef(tool);
  const countRef = useRef(1);
  const planeRef = useRef(plane);
  toolRef.current = tool;
  planeRef.current = plane;
  const [mprCursor, setMprCursor] = useState({ axial: 0, coronal: 0, sagittal: 0 });
  const [huMin, setHuMin] = useState('-1000');
  const [huMax, setHuMax] = useState('-500');
  const [huColor, setHuColor] = useState('red');
  const [huOpacity, setHuOpacity] = useState(55);
  const [huVisible, setHuVisible] = useState(true);
  const [huMask, setHuMask] = useState('');
  const [vesselOn, setVesselOn] = useState(false);
  const [vesselUrl, setVesselUrl] = useState('');
  const [vesselBusy, setVesselBusy] = useState(false);
  const [vesselError, setVesselError] = useState('');
  const [vesselPreset, setVesselPreset] = useState('all');
  const [vesselBright, setVesselBright] = useState(true);
  const [vesselOpacity, setVesselOpacity] = useState(70);
  const [vesselSensitivity, setVesselSensitivity] = useState(50);
  const [vesselAnatomyOpacity, setVesselAnatomyOpacity] = useState(100);
  const [vesselComposite, setVesselComposite] = useState('');
  const [vesselMode, setVesselMode] = useState('both');
  const [vesselJob, setVesselJob] = useState(null);
  const [vesselVolume, setVesselVolume] = useState(null);
  const [vesselApplied, setVesselApplied] = useState('');
  const vesselCache = useRef(new Map());
  const [huStats, setHuStats] = useState(null);
  const [huError, setHuError] = useState('');
  const [huTissueId, setHuTissueId] = useState('air');
  const [appliedThreshold, setAppliedThreshold] = useState(null);
  const [thresholdWindowMode, setThresholdWindowMode] = useState('auto');
  const [thresholdCenter, setThresholdCenter] = useState('40');
  const [thresholdWidth, setThresholdWidth] = useState('400');
  const [isolateRange, setIsolateRange] = useState(false);
  const [neuro, setNeuro] = useState(null);
  const [neuroBusy, setNeuroBusy] = useState(false);
  const [neuroError, setNeuroError] = useState('');
  const [segOverlay, setSegOverlay] = useState(null);
  const [segJob, setSegJob] = useState(null);
  const neuroReq = useRef(0);
  const thresholdReq = useRef(0);
  const neuroAbort = useRef(null);
  const sharedThreshold = useMemo(() => (
    huVisible && appliedThreshold
      ? { low: appliedThreshold.low, high: appliedThreshold.high, displayCenter: appliedThreshold.displayCenter, displayWidth: appliedThreshold.displayWidth, opacity: huOpacity }
      : null
  ), [huVisible, appliedThreshold, huOpacity, isolateRange]);

  useEffect(() => () => { neuroAbort.current?.abort(); }, []);
  useEffect(() => {
    setInspectorTab(activePanel === 'ai' ? 'ai' : 'findings');
  }, [activePanel]);

  function commitSharedThreshold(next) {
    if (!next) {
      clearThreshold();
      return;
    }
    setHuMin(String(next.low));
    setHuMax(String(next.high));
    setHuColor(next.color || huColor);
    setHuOpacity(next.opacity ?? huOpacity);
    setAppliedThreshold(next);
  }

  function toggleVessels() {
    if (vesselOn) {
      setVesselOn(false);
      setVesselError('');
      if (vesselJob?.job_id && ['queued', 'running', 'cancelling'].includes(vesselJob.status)) {
        apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/vessel-volume/${vesselJob.job_id}/cancel`, { method: 'POST' }).catch(() => {});
      }
      return;
    }
    setVesselOn(true);
    if (vesselMode === 'original') setVesselMode('both');
    if (vesselAnatomyOpacity <= 0) setVesselAnatomyOpacity(100);
    setVesselApplied(`${slide.id}|${vesselPreset}|${vesselBright}`);
  }

  useEffect(() => {
    setNeuro((current) => {
      if (!current?.selection || current.stale) return current;
      const nifti = slide.file_type === 'nifti';
      const activePlane = viewMode === 'mpr' ? plane : (nifti ? plane : 'axial');
      const activeIndex = viewMode === 'mpr' ? (mprCursor?.[activePlane] ?? index) : index;
      const same = current.selection.slide_id === slide.id
        && current.selection.plane === activePlane
        && current.selection.index === activeIndex;
      return same ? current : { ...current, stale: true };
    });
  }, [slide.id, slide.file_type, viewMode, plane, index, mprCursor]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.detail || 'Could not read imaging metadata');
        setAppliedThreshold(null);
        setIsolateRange(false);
        setNeuro(null);
        setNeuroError('');
        setMeta(body);
        const axialCount = body.plane_counts?.axial || body.instance_count || 1;
        if (body.plane_counts) {
          const cursor = midCursor(body.plane_counts);
          setMprCursor(cursor);
          setIndex(cursor.axial);
          if (slide.file_type === 'nifti') setViewMode('mpr');
        } else {
          const mid = Math.floor((axialCount - 1) / 2);
          setIndex(mid);
          setMprCursor({ axial: mid, coronal: 0, sagittal: 0 });
        }
        setTool(axialCount > 1 || body.plane_counts ? 'stack' : 'zoom');
        const supportsHu = Boolean(body.calibration?.hu_threshold_supported);
        if (supportsHu) {
          const air = findHuTissuePreset('air');
          setHuTissueId('air');
          setHuMin(String(air.min));
          setHuMax(String(air.max));
        } else {
          setHuTissueId('');
          setHuMin('0');
          setHuMax('100');
        }
      })
      .catch((error) => { if (error.name !== 'AbortError') onError?.(error.message); });
    return () => controller.abort();
  }, [slide.id, onError]);

  useEffect(() => {
    if (!meta || viewMode !== '2d') return undefined;
    const controller = new AbortController();
    const countForPlane = meta.plane_counts?.[plane] || meta.instance_count || 1;
    const slice = Math.min(index, countForPlane - 1);
    const params = new URLSearchParams({ index: String(slice), plane });
    if (wlCenter != null && wlWidth != null && wlWidth > 0) {
      params.set('center', String(wlCenter));
      params.set('width', String(wlWidth));
    }
    if (appliedThreshold && huVisible) {
      params.set('min_value', String(appliedThreshold.low));
      params.set('max_value', String(appliedThreshold.high));
      if (appliedThreshold.displayCenter != null && appliedThreshold.displayWidth > 0) {
        params.set('display_center', String(appliedThreshold.displayCenter));
        params.set('display_width', String(appliedThreshold.displayWidth));
      }
    }
    setFrameError('');
    apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/frame?${params}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.detail || 'Could not render this slice');
        }
        const blob = await response.blob();
        const next = URL.createObjectURL(blob);
        setUrl((current) => { if (current) URL.revokeObjectURL(current); return next; });
      })
      .catch((error) => { if (error.name !== 'AbortError') { setFrameError(error.message); onError?.(error.message); } });
    return () => controller.abort();
  }, [meta, index, plane, wlCenter, wlWidth, slide.id, onError, viewMode, appliedThreshold, huVisible]);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { if (huMask) URL.revokeObjectURL(huMask); }, [huMask]);
  useEffect(() => () => { if (vesselUrl) URL.revokeObjectURL(vesselUrl); }, [vesselUrl]);

  useEffect(() => {
    if (!vesselOn || !meta || viewMode === '3d' || !vesselApplied) {
      setVesselUrl((current) => { if (current) URL.revokeObjectURL(current); return ''; });
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const countForPlane = meta.plane_counts?.[plane] || meta.instance_count || 1;
      const slice = Math.min(index, countForPlane - 1);
      const [, preset, bright] = vesselApplied.split('|');
      const params = new URLSearchParams({ index: String(slice), plane, preset, bright });
      setVesselBusy(true);
      setVesselError('');
      apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/vessel-preview?${params}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(body.detail || 'Vessel enhancement failed');
          }
          const blob = await response.blob();
          const next = URL.createObjectURL(blob);
          setVesselUrl((current) => { if (current) URL.revokeObjectURL(current); return next; });
        })
        .catch((error) => { if (error.name !== 'AbortError') setVesselError(error.message); })
        .finally(() => { if (!controller.signal.aborted) setVesselBusy(false); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [vesselOn, meta, viewMode, plane, index, vesselApplied, slide.id]);

  useEffect(() => {
    if (!vesselOn || !url || !vesselUrl || vesselMode === 'original' || viewMode === '3d') {
      setVesselComposite('');
      return undefined;
    }
    let cancelled = false;
    const base = new Image();
    const response = new Image();
    base.src = url;
    response.src = vesselUrl;
    Promise.all([
      new Promise((resolve, reject) => { base.onload = resolve; base.onerror = reject; }),
      new Promise((resolve, reject) => { response.onload = resolve; response.onerror = reject; }),
    ]).then(() => {
      if (cancelled) return;
      const width = base.naturalWidth;
      const height = base.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(base, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height);
      context.drawImage(response, 0, 0, width, height);
      const vessel = context.getImageData(0, 0, width, height);
      const anatomy = vesselAnatomyOpacity / 100;
      const strength = vesselOpacity / 100;
      const gate = 0.08 + (1 - vesselSensitivity / 100) * 0.72;
      const data = pixels.data;
      const mask = vessel.data;
      for (let index = 0; index < data.length; index += 4) {
        const raw = mask[index] / 255;
        const span = Math.max(0.001, 1 - gate);
        const emphasis = Math.min(1, Math.max(0, (raw - gate) / span));
        const gray = data[index];
        let value;
        if (vesselMode === 'vessel') value = gray * emphasis * strength;
        else value = gray * (anatomy + emphasis * strength * (1.65 - anatomy));
        const shown = Math.max(0, Math.min(255, value));
        data[index] = shown;
        data[index + 1] = shown;
        data[index + 2] = shown;
      }
      context.putImageData(pixels, 0, 0);
      canvas.toBlob((blob) => {
        if (cancelled || !blob) return;
        const next = URL.createObjectURL(blob);
        setVesselComposite((current) => { if (current) URL.revokeObjectURL(current); return next; });
      }, 'image/png');
    }).catch(() => { if (!cancelled) setVesselError('The 2D vessel response could not be combined with this slice'); });
    return () => { cancelled = true; };
  }, [vesselOn, url, vesselUrl, vesselMode, vesselOpacity, vesselSensitivity, vesselAnatomyOpacity, viewMode]);

  useEffect(() => {
    if (!vesselApplied || viewMode !== '3d') return undefined;
    const cached = vesselCache.current.get(vesselApplied);
    if (cached) {
      setVesselVolume(cached);
      setVesselBusy(false);
      setVesselError('');
      return undefined;
    }
    const key = vesselApplied;
    const [, preset, bright] = key.split('|');
    const controller = new AbortController();
    let stopped = false;
    setVesselBusy(true);
    setVesselError('');
    const params = new URLSearchParams({ preset, bright });
    const run = async () => {
      const started = await apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/vessel-volume?${params}`, { method: 'POST', signal: controller.signal });
      const startBody = await started.json().catch(() => ({}));
      if (!started.ok) throw new Error(startBody.detail || 'Could not start 3D vessel enhancement');
      if (stopped) return;
      setVesselJob(startBody);
      const poll = async () => {
        const response = await apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/vessel-volume/${startBody.job_id}`);
        const body = await response.json().catch(() => ({}));
        if (stopped) return;
        if (!response.ok) throw new Error(body.detail || 'Vessel job status failed');
        setVesselJob((current) => ({ ...current, ...body }));
        if (body.status === 'completed') {
          const data = await apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/vessel-volume/${startBody.job_id}/data`);
          if (!data.ok) throw new Error('The vessel volume could not be loaded');
          const dims = [Number(data.headers.get('X-Dim-I')), Number(data.headers.get('X-Dim-J')), Number(data.headers.get('X-Dim-K'))];
          const spacing = [Number(data.headers.get('X-Spacing-I')), Number(data.headers.get('X-Spacing-J')), Number(data.headers.get('X-Spacing-K'))];
          const values = new Float32Array(await data.arrayBuffer());
          if (values.length !== dims[0] * dims[1] * dims[2]) throw new Error('Vessel volume size does not match its dimensions');
          let min = Infinity;
          let max = -Infinity;
          let sum = 0;
          for (let index = 0; index < values.length; index += 1) {
            const sample = values[index];
            if (sample < min) min = sample;
            if (sample > max) max = sample;
            sum += sample;
          }
          const summary = {
            jobId: startBody.job_id,
            dims,
            bytes: values.byteLength,
            min, max, mean: sum / values.length,
            p99: Number(data.headers.get('X-Vessel-P99')),
            nonzero: Number(data.headers.get('X-Vessel-Nonzero')),
          };
          console.info('[vessel] decoded', summary);
          if (!(max > 0.05) || summary.nonzero < 0.001) {
            setVesselError('This volume produced almost no tubular response. The original anatomy was left unchanged. A contrast angiography scan is more suitable than a structural MRI.');
          }
          const payload = { values, dims, spacing, key };
          vesselCache.current.set(key, payload);
          if (!stopped) setVesselVolume(payload);
          setVesselBusy(false);
          return;
        }
        if (body.status === 'failed' || body.status === 'cancelled') {
          setVesselError(body.error || '3D vessel enhancement stopped');
          setVesselBusy(false);
          return;
        }
        setTimeout(poll, 1500);
      };
      await poll();
    };
    run().catch((error) => { if (error.name !== 'AbortError' && !stopped) { setVesselError(error.message); setVesselBusy(false); } });
    return () => { stopped = true; controller.abort(); };
  }, [vesselApplied, viewMode, slide.id]);
  useEffect(() => {
    setHuMask('');
    setHuStats(null);
    setHuError('');
    setAppliedThreshold(null);
  }, [slide.id]);
  useEffect(() => {
    setNatural({ w: 0, h: 0 });
    setFitSize({ w: 0, h: 0 });
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [slide.id, plane]);
  useEffect(() => () => { if (wlTimer.current) window.clearTimeout(wlTimer.current); }, []);

  useEffect(() => {
    function updateFit() {
      const stage = stageRef.current;
      if (!stage || !natural.w || !natural.h) return;
      const pad = 28;
      const availW = Math.max(1, stage.clientWidth - pad);
      const availH = Math.max(1, stage.clientHeight - pad);
      const ratio = Math.min(availW / natural.w, availH / natural.h);
      setFitSize({
        w: Math.max(1, Math.floor(natural.w * ratio)),
        h: Math.max(1, Math.floor(natural.h * ratio)),
      });
    }
    updateFit();
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(updateFit);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [natural.w, natural.h, panelOpen, viewMode]);

  const count = meta?.plane_counts?.[plane] || meta?.instance_count || 1;
  countRef.current = count;
  const huSupported = Boolean(meta?.calibration?.hu_threshold_supported);
  const isCt = huSupported || String(meta?.modality || '').includes('CT');
  const isVolume = slide.file_type === 'nifti' && Boolean(meta?.plane_counts);
  const mprSupported = isVolume;
  const unitLabel = huSupported ? 'HU' : 'intensity';
  const selectedTissue = findHuTissuePreset(huTissueId);
  const markers = isVolume ? PLANE_MARKERS[plane] : null;
  const windowLabel = preset || (wlCenter != null && wlWidth != null ? `${Math.round(wlCenter)} / ${Math.round(wlWidth)}` : 'Auto');
  const volumeDepth = meta?.plane_counts?.axial || meta?.level_count || meta?.instance_count;
  const dimensionsLabel = meta?.width && meta?.height
    ? (isVolume && volumeDepth ? `${meta.width} × ${meta.height} × ${volumeDepth}` : `${meta.width} × ${meta.height}`)
    : 'Dimensions from the rendered slice.';

  function zoomBy(factor) {
    setScale((value) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value * factor)));
  }

  function resetView() {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }

  function selectPlane(item) {
    const next = meta?.plane_counts?.[item] || 1;
    setPlane(item);
    const cursorIndex = mprCursor[item] ?? Math.floor((next - 1) / 2);
    setIndex(cursorIndex);
    resetView();
  }

  function applyPreset(name) {
    setPreset(name);
    if (!name) {
      setWlCenter(null);
      setWlWidth(null);
      setWlCenterInput('');
      setWlWidthInput('');
      return;
    }
    const range = PRESETS.CT[name];
    if (!range) return;
    setWlCenter(range[0]);
    setWlWidth(range[1]);
    setWlCenterInput(String(range[0]));
    setWlWidthInput(String(range[1]));
  }

  function commitWl(center, width) {
    if (!Number.isFinite(center) || !Number.isFinite(width) || width <= 0) return;
    setPreset('');
    setWlCenter(center);
    setWlWidth(width);
    setWlCenterInput(String(Math.round(center * 10) / 10));
    setWlWidthInput(String(Math.round(width * 10) / 10));
  }

  function scheduleWl(center, width) {
    // Update readout immediately; debounce the image refetch so drags do not cancel every request.
    setPreset('');
    setWlCenterInput(String(Math.round(center * 10) / 10));
    setWlWidthInput(String(Math.round(width * 10) / 10));
    if (wlTimer.current) window.clearTimeout(wlTimer.current);
    wlTimer.current = window.setTimeout(() => commitWl(center, width), 120);
  }

  function flushWl() {
    if (wlTimer.current) {
      window.clearTimeout(wlTimer.current);
      wlTimer.current = null;
    }
    if (!wlDrag.current?.last) return;
    commitWl(wlDrag.current.last.center, wlDrag.current.last.width);
  }

  function stepSlice(delta) {
    const total = countRef.current;
    const activePlane = planeRef.current;
    if (total <= 1) return;
    setIndex((value) => {
      const next = Math.min(total - 1, Math.max(0, value + delta));
      setMprCursor((cursor) => ({ ...cursor, [activePlane]: next }));
      return next;
    });
  }

  // Attach wheel when the 2D stage mounts (callback ref survives view-mode switches).
  const attachStage = (node) => {
    if (stageRef.current?.__vistaWheelCleanup) {
      stageRef.current.__vistaWheelCleanup();
      delete stageRef.current.__vistaWheelCleanup;
    }
    stageRef.current = node;
    if (!node) return;
    const onWheelNative = (event) => {
      event.preventDefault();
      const currentTool = toolRef.current;
      if (event.ctrlKey || event.metaKey || currentTool === 'zoom' || countRef.current <= 1) {
        zoomBy(event.deltaY > 0 ? 0.9 : 1.1);
        return;
      }
      stepSlice(event.deltaY > 0 ? 1 : -1);
    };
    node.addEventListener('wheel', onWheelNative, { passive: false });
    node.__vistaWheelCleanup = () => node.removeEventListener('wheel', onWheelNative);
  };

  function onStagePointerDown(event) {
    if (event.button != null && event.button !== 0) return;
    const currentTool = toolRef.current;
    if (currentTool === 'pan') {
      drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
    if (currentTool === 'wl') {
      const startCenter = wlCenter ?? (isCt ? 40 : 0);
      const startWidth = wlWidth ?? (isCt ? 400 : 1000);
      wlDrag.current = {
        x: event.clientX,
        y: event.clientY,
        center: startCenter,
        width: startWidth,
        last: { center: startCenter, width: startWidth },
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    }
  }

  function onStagePointerMove(event) {
    if (drag.current) {
      setOffset({
        x: drag.current.ox + event.clientX - drag.current.x,
        y: drag.current.oy + event.clientY - drag.current.y,
      });
      return;
    }
    if (!wlDrag.current) return;
    const dx = event.clientX - wlDrag.current.x;
    const dy = event.clientY - wlDrag.current.y;
    const nextWidth = Math.max(1, wlDrag.current.width + dx * 2);
    const nextCenter = wlDrag.current.center - dy * 1.5;
    wlDrag.current.last = { center: nextCenter, width: nextWidth };
    scheduleWl(nextCenter, nextWidth);
  }

  function onStagePointerUp(event) {
    if (wlDrag.current) flushWl();
    drag.current = null;
    wlDrag.current = null;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      /* already released */
    }
  }

  async function fetchThresholdMask(sliceIndex, planeName, low, high, color, signal) {
    const params = new URLSearchParams({
      index: String(sliceIndex),
      min_hu: String(low),
      max_hu: String(high),
      color,
      plane: planeName,
      scale: huSupported ? 'hu' : 'native',
    });
    const response = await apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/hu-mask?${params}`, { signal });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const detail = typeof body.detail === 'string' ? body.detail : '';
      throw new Error(detail || 'Threshold is not available for this image');
    }
    const blob = await response.blob();
    return {
      url: URL.createObjectURL(blob),
      stats: {
        matching: Number(response.headers.get('X-Matching-Pixels') || 0),
        eligible: Number(response.headers.get('X-Eligible-Pixels') || 0),
        percentage: response.headers.get('X-Percentage') || '0',
        width: response.headers.get('X-Width'),
        height: response.headers.get('X-Height'),
        unit: response.headers.get('X-Unit') || (huSupported ? 'HU' : 'intensity'),
        valueMin: response.headers.get('X-Value-Min'),
        valueMax: response.headers.get('X-Value-Max'),
      },
    };
  }

  async function applyHu(event) {
    event.preventDefault();
    setHuError('');
    const low = Number(huMin);
    const high = Number(huMax);
    if (!Number.isFinite(low) || !Number.isFinite(high)) {
      setHuError('Enter a numeric minimum and maximum.');
      return;
    }
    if (low > high) {
      setHuError('Maximum must be greater than or equal to the minimum.');
      return;
    }
    const manual = thresholdWindowMode === 'manual';
    const displayCenter = manual ? Number(thresholdCenter) : null;
    const displayWidth = manual ? Number(thresholdWidth) : null;
    if (manual && (!Number.isFinite(displayCenter) || !Number.isFinite(displayWidth) || displayWidth <= 0)) {
      setHuError('Enter a threshold display center and a width greater than 0, or use Auto.');
      return;
    }
    setHuVisible(true);
    setAppliedThreshold({ low, high, displayCenter, displayWidth });
  }

  function clearThreshold() {
    thresholdReq.current += 1;
    setAppliedThreshold(null);
    setHuMask((current) => { if (current) URL.revokeObjectURL(current); return ''; });
    setHuStats(null);
    setHuError('');
  }

  // Grayscale threshold is rendered in the slice itself. Do not paint a color mask.
  useEffect(() => {
    setHuMask((current) => { if (current) URL.revokeObjectURL(current); return ''; });
    setHuStats(null);
    return undefined;
  }, [appliedThreshold, huVisible]);

  useEffect(() => {
    const changed = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  function toggleFullscreen() {
    const node = shellRef.current;
    if (!node) return;
    if (document.fullscreenElement === node) document.exitFullscreen();
    else node.requestFullscreen?.();
  }

  function enterMpr() {
    if (!mprSupported) return;
    setViewMode('mpr');
    setMprCursor((cursor) => ({
      ...midCursor(meta?.plane_counts),
      ...cursor,
      [plane]: index,
    }));
  }

  function syncFromMpr(nextCursor) {
    setMprCursor(nextCursor);
    if (viewMode === '2d') setIndex(nextCursor[plane] || 0);
  }

  return (
    <div className={`radiology-workstation${fullscreen ? ' is-fullscreen' : ''}`} ref={shellRef}>
      <div className="radiology-toolbar advanced-viewer-toolbar" role="toolbar" aria-label="Imaging viewer">
        <div className="radiology-toolbar__group toolbar-group">
          <button type="button" className={`btn-toolbar${viewMode === '2d' ? ' btn-toolbar--active' : ''}`} onClick={() => { if (plane === '3d') setPlane('axial'); setViewMode('2d'); }}><Scan size={14} /> 2D</button>
          <button type="button" className={`btn-toolbar${viewMode === '3d' ? ' btn-toolbar--active' : ''}`} disabled={!meta?.volume_supported} title={meta?.volume_supported ? 'Full-screen volume rendering' : 'A 3D view needs a NIfTI volume or a DICOM series of at least 8 images'} onClick={() => setViewMode('3d')}><Box size={14} /> 3D</button>
          <button
            type="button"
            className={`btn-toolbar${viewMode === 'mpr' ? ' btn-toolbar--active' : ''}`}
            disabled={!mprSupported}
            title={mprSupported ? 'Linked axial, coronal, and sagittal planes' : 'MPR needs a NIfTI volume'}
            onClick={enterMpr}
          >
            <Columns2 size={14} /> MPR
          </button>
        </div>
        {(viewMode === '2d' || viewMode === 'mpr') && (
          <div className="radiology-toolbar__group toolbar-group">
            {viewMode === '2d' && (
              <>
                <button type="button" className="btn-toolbar" title="Zoom in" onClick={() => { setTool('zoom'); zoomBy(1.25); }}><ZoomIn size={14} /></button>
                <button type="button" className="btn-toolbar" title="Zoom out" onClick={() => { setTool('zoom'); zoomBy(0.8); }}><ZoomOut size={14} /></button>
                <button type="button" className={`btn-toolbar${tool === 'pan' ? ' btn-toolbar--active' : ''}`} title="Pan" onClick={() => setTool('pan')}><Hand size={14} /></button>
                <button type="button" className="btn-toolbar" title="Fit" onClick={resetView}>Fit</button>
              </>
            )}
            <button
              type="button"
              className={`btn-toolbar${tool === 'wl' ? ' btn-toolbar--active' : ''}`}
              title="Window/Level: select, then drag on the image — horizontal width, vertical level"
              onClick={() => setTool('wl')}
            >
              <SunMedium size={14} /> W/L
            </button>
            <button type="button" className="btn-toolbar" title="Reset view and window" onClick={() => { resetView(); applyPreset(''); }}><RotateCcw size={14} /></button>
            {(viewMode === '2d' ? count > 1 : Boolean(meta?.plane_counts || (meta?.instance_count || 0) > 1)) && (
              <button
                type="button"
                className={`btn-toolbar${tool === 'stack' ? ' btn-toolbar--active' : ''}`}
                title="Scroll slices with the mouse wheel over the image"
                onClick={() => setTool('stack')}
              >
                Slices
              </button>
            )}
            {viewMode === '2d' && isVolume && (
              <div className="radiology-toolbar__group toolbar-group" role="group" aria-label="Plane">
                {['axial', 'coronal', 'sagittal'].map((item) => (
                  <button type="button" key={item} className={`btn-toolbar${plane === item ? ' btn-toolbar--active' : ''}`} onClick={() => selectPlane(item)}>
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="radiology-toolbar__group toolbar-group toolbar-group--right radiology-toolbar__group--end">
          <button type="button" className={`btn-toolbar${vesselOn ? ' btn-toolbar--active' : ''}`} title="Turn Frangi vessel enhancement on or off. It does not confirm that a structure is a blood vessel." onClick={toggleVessels}><GitBranch size={14} /> {vesselOn ? 'Vessels on' : 'Vessels'}</button>
          <button type="button" className="btn-toolbar" title="Fullscreen" onClick={toggleFullscreen}><Maximize2 size={14} /></button>
          <button type="button" className={`btn-toolbar${panelOpen ? ' btn-toolbar--active' : ''}`} onClick={() => setPanelOpen((value) => !value)}>{panelOpen ? 'Hide panel' : 'Show panel'}</button>
        </div>
      </div>

      <div className={`radiology-workstation__body${panelOpen ? '' : ' is-panel-closed'}`}>
        {viewMode === '3d' ? (
          <MedicalVolume3DViewer
            slideId={slide.id}
            hu={huSupported}
            externalThreshold={sharedThreshold}
            onCommitThreshold={commitSharedThreshold}
            segmentation={segJob?.job?.status === 'completed' && segJob.visible ? { jobId: segJob.job.job_id, rois: segJob.rois, opacity: segJob.opacity, visible: true } : null}
            vesselVolume={vesselOn && vesselVolume?.key === vesselApplied ? vesselVolume : null}
            vesselMode={vesselOn ? vesselMode : 'off'}
            vesselOpacity={vesselOpacity}
            vesselSensitivity={vesselSensitivity}
            vesselAnatomyOpacity={vesselAnatomyOpacity}
          />
        ) : viewMode === 'mpr' ? (
          <RadiologyMprViewer
            slideId={slide.id}
            planeCounts={meta?.plane_counts}
            wlCenter={wlCenter}
            wlWidth={wlWidth}
            cursor={mprCursor}
            onCursorChange={syncFromMpr}
            activePlane={plane}
            onActivePlane={(next) => setPlane(next === '3d' ? '3d' : next)}
            hu={huSupported}
            showVolume={Boolean(meta?.volume_supported)}
            threshold={sharedThreshold}
            studyLabel={meta?.patient_name || meta?.study_description || slide.name || ''}
            modalityLabel={meta?.modality || slide.format || ''}
            tool={tool}
            segmentation={segJob?.job?.status === 'completed' && segJob.visible ? { jobId: segJob.job.job_id, rois: segJob.rois, opacity: segJob.opacity, visible: true } : null}
          />
        ) : (
          <div
            ref={attachStage}
            className={`viewer radiology-stage${tool === 'pan' ? ' is-pan' : ''}${tool === 'wl' ? ' is-wl' : ''}${tool === 'stack' ? ' is-stack' : ''}`}
            onPointerDown={onStagePointerDown}
            onPointerMove={onStagePointerMove}
            onPointerUp={onStagePointerUp}
            onPointerCancel={onStagePointerUp}
          >
            {frameError ? <p className="viewer-hint-bar">{frameError}</p> : url && (
              <div
                className="radiology-stage__frame"
                data-fitted={fitSize.w ? '' : undefined}
                style={{
                  width: fitSize.w || undefined,
                  height: fitSize.h || undefined,
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                }}
              >
                <img
                  src={vesselOn && vesselComposite && vesselMode !== 'original' ? vesselComposite : url}
                  alt=""
                  draggable={false}
                  onLoad={(event) => {
                    const { naturalWidth: w, naturalHeight: h } = event.currentTarget;
                    if (w && h) setNatural({ w, h });
                  }}
                />
                {huMask && <img className="radiology-stage__overlay" src={huMask} alt="" style={{ opacity: huOpacity / 100 }} />}
                {typeof localStorage !== 'undefined' && localStorage.getItem('vistaVesselDebug') === '1' && vesselUrl && (
                  <img src={vesselUrl} alt="" style={{ position: 'absolute', right: 8, bottom: 8, width: 160, height: 'auto', outline: '1px solid #fff', background: '#000' }} />
                )}
                {segOverlay && <img className="neuromri-cam" src={segOverlay.src} alt="" style={{ opacity: (segOverlay.opacity ?? 55) / 100 }} />}
              </div>
            )}
            <div className="radiology-overlay radiology-overlay--tl">
              <span>{meta?.patient_name || meta?.study_description || slide.name || 'Study'}</span>
              <span>{meta?.modality || slide.format || 'Image'}{meta?.series_description ? ` · ${meta.series_description}` : ''}</span>
              <span>{count > 1 ? `Im: ${Math.min(index + 1, count)} / ${count}` : 'Single image'}</span>
            </div>
            <div className="radiology-overlay radiology-overlay--tr">
              <span>Zoom {Math.round(scale * 100)}%</span>
              <span>W: {wlWidth != null ? Math.round(wlWidth) : 'Auto'} L: {wlCenter != null ? Math.round(wlCenter) : 'Auto'}</span>
              {meta && !meta.spacing_available && <span>Spacing N/A</span>}
            </div>
            <div className="radiology-overlay radiology-overlay--bl">
              <span>{plane.toUpperCase()}</span>
              <span>{meta?.intensity_unit || (huSupported ? 'HU' : '')}</span>
            </div>
            <div className="radiology-overlay radiology-overlay--br">
              <span>{dimensionsLabel}</span>
            </div>
            {markers && (
              <>
                <span className="radiology-marker radiology-marker--left">{markers.left}</span>
                <span className="radiology-marker radiology-marker--right">{markers.right}</span>
                <span className="radiology-marker radiology-marker--top">{markers.top}</span>
                <span className="radiology-marker radiology-marker--bottom">{markers.bottom}</span>
              </>
            )}
          </div>
        )}

        {panelOpen && (
          <aside className={`annotation-panel annotation-panel--${inspectorTab}`} aria-label="Imaging controls">
            <Tabs
              className="findings-tabs"
              ariaLabel="Viewer findings"
              value={inspectorTab}
              onChange={setInspectorTab}
              items={[{ value: 'findings', label: 'Findings' }, { value: 'ai', label: 'AI insights' }]}
            />

            {inspectorTab === 'findings' && (
              <>
                <section className="selected-findings">
                  <div>
                    <strong>Display</strong>
                  </div>
                  <p className="imaging-dims">{dimensionsLabel}</p>
                  <p className="imaging-note">
                    {viewMode === 'mpr'
                      ? 'VolView-style layout · axial / coronal / sagittal / 3D · click crosshairs · wheel scrolls a plane'
                      : (isVolume ? `${plane.charAt(0).toUpperCase() + plane.slice(1)} plane` : 'Rendered frame')}
                    {meta?.modality ? ` · ${meta.modality}` : ''}
                  </p>
                  <label>Window preset
                    <select value={preset} onChange={(event) => applyPreset(event.target.value)}>
                      <option value="">Auto / Custom</option>
                      {Object.keys(PRESETS.CT).map((name) => <option key={name} value={name}>{name}</option>)}
                    </select>
                  </label>
                  <div className="imaging-pair">
                    <label>Level (center)
                      <input
                        type="text"
                        inputMode="decimal"
                        value={wlCenterInput}
                        placeholder="Auto"
                        onChange={(event) => setWlCenterInput(event.target.value)}
                        onBlur={() => {
                          const center = Number(wlCenterInput);
                          const width = Number(wlWidthInput || wlWidth || (isCt ? 400 : 1000));
                          if (wlCenterInput.trim() === '') applyPreset('');
                          else commitWl(center, width);
                        }}
                      />
                    </label>
                    <label>Window (width)
                      <input
                        type="text"
                        inputMode="decimal"
                        value={wlWidthInput}
                        placeholder="Auto"
                        onChange={(event) => setWlWidthInput(event.target.value)}
                        onBlur={() => {
                          const width = Number(wlWidthInput);
                          const center = Number(wlCenterInput || wlCenter || (isCt ? 40 : 0));
                          if (wlWidthInput.trim() === '') applyPreset('');
                          else commitWl(center, width);
                        }}
                      />
                    </label>
                  </div>
                  <p className="imaging-note">
                    {viewMode === 'mpr'
                      ? 'MPR: wheel over a plane to scroll slices. Select W/L then drag on a plane to change window/level. Side-panel presets also apply.'
                      : viewMode === '3d'
                        ? 'Window and level apply to the 2D and MPR slices. Volume opacity and rendering preset stay on the 3D display controls.'
                        : '2D: select W/L then drag on the image (↔ width, ↕ level). Wheel scrolls slices (Ctrl+wheel zooms).'}
                  </p>
                </section>

                <section className="imaging-panel__section">
                  <div className="annotation-panel-heading">
                    <div>
                      <h3>Vessel enhancement</h3>
                      <span>{viewMode === '3d' ? '3D Frangi vesselness volume' : 'Frangi vesselness, this slice'}</span>
                    </div>
                  </div>
                  <p className="imaging-note">Enhances tubular structures mathematically. It does not confirm that a bright line is a vessel, and it does not change the original scan or the HU threshold.</p>
                  <label className="imaging-check">
                    <input type="checkbox" checked={vesselOn} onChange={toggleVessels} />
                    {vesselOn ? 'Vessel enhancement on' : 'Enable vessel enhancement'}
                  </label>
                  <label>Scale
                    <select value={vesselPreset} onChange={(event) => setVesselPreset(event.target.value)}>
                      <option value="fine">Fine structures</option>
                      <option value="medium">Medium structures</option>
                      <option value="large">Large structures</option>
                      <option value="all">All scales</option>
                    </select>
                  </label>
                  <label>Structure polarity
                    <select value={vesselBright ? 'bright' : 'dark'} onChange={(event) => setVesselBright(event.target.value === 'bright')}>
                      <option value="bright">Bright tubular structures</option>
                      <option value="dark">Dark tubular structures</option>
                    </select>
                  </label>
                  <label>Enhancement sensitivity
                    <input type="range" min="1" max="100" value={vesselSensitivity} onChange={(event) => setVesselSensitivity(Number(event.target.value))} />
                  </label>
                  <label>Enhancement strength
                    <input type="range" min="0" max="100" value={vesselOpacity} onChange={(event) => setVesselOpacity(Number(event.target.value))} />
                  </label>
                  {viewMode !== '3d' && (
                    <>
                      <label>Original anatomy opacity
                        <input type="range" min="0" max="100" value={vesselAnatomyOpacity} onChange={(event) => setVesselAnatomyOpacity(Number(event.target.value))} />
                      </label>
                      <label>Display
                        <select value={vesselMode} onChange={(event) => setVesselMode(event.target.value)}>
                          <option value="original">Original anatomy</option>
                          <option value="vessel">Vessel enhancement only</option>
                          <option value="both">Anatomy and vessel enhancement</option>
                        </select>
                      </label>
                    </>
                  )}
                  {viewMode === '3d' && (
                    <>
                      <label>Original anatomy opacity
                        <input type="range" min="0" max="100" value={vesselAnatomyOpacity} onChange={(event) => setVesselAnatomyOpacity(Number(event.target.value))} />
                      </label>
                      <label>3D display
                        <select value={vesselMode} onChange={(event) => setVesselMode(event.target.value)}>
                          <option value="original">Original anatomy</option>
                          <option value="vessel">Vessel enhancement only</option>
                          <option value="both">Anatomy and vessel enhancement</option>
                        </select>
                      </label>
                    </>
                  )}
                  <div className="imaging-stack">
                    <button type="button" className="btn-toolbar" onClick={() => { setVesselOn(true); setVesselApplied(`${slide.id}|${vesselPreset}|${vesselBright}`); }}>Apply</button>
                    <button type="button" className="btn-toolbar" onClick={() => { setVesselPreset('all'); setVesselBright(true); setVesselSensitivity(50); setVesselOpacity(70); setVesselAnatomyOpacity(100); setVesselMode('both'); setVesselApplied(''); setVesselVolume(null); setVesselError(''); setVesselJob(null); }}>Reset</button>
                    <button type="button" className="btn-toolbar" disabled={!['queued', 'running', 'cancelling'].includes(vesselJob?.status)} onClick={() => {
                      if (!vesselJob?.job_id) return;
                      setVesselJob((current) => ({ ...current, status: 'cancelling', stage: 'Cancelling' }));
                      apiFetch(`${API_BASE_URL}/api/slides/${slide.id}/radiology/vessel-volume/${vesselJob.job_id}/cancel`, { method: 'POST' });
                    }}>Cancel processing</button>
                  </div>
                  {vesselApplied && vesselApplied !== `${slide.id}|${vesselPreset}|${vesselBright}` && <p className="imaging-note">The displayed result is from the previous scale or polarity. Apply to calculate the current selection.</p>}
                  {vesselMode === 'both' && vesselAnatomyOpacity >= 100 && vesselVolume && <p className="imaging-note">Original anatomy opacity is 100%, so the unenhanced volume covers the enhancement. Lower it, or choose Vessel enhancement only.</p>}
                  {vesselBusy && <p className="imaging-note">{vesselJob?.stage ? `${vesselJob.stage} (${vesselJob.progress || 0}%)` : 'Calculating vesselness…'}</p>}
                  {vesselError && <p className="imaging-note" role="alert">{vesselError}</p>}
                </section>

                <section className="imaging-panel__section">
                  <div className="annotation-panel-heading">
                    <div>
                      <h3>{huSupported ? 'HU thresholding' : 'Intensity thresholding'}</h3>
                      <span>Threshold only — grayscale</span>
                    </div>
                  </div>
                  <form className="imaging-stack" onSubmit={applyHu}>
                    <label className="imaging-check">
                      <input type="checkbox" checked={huVisible && Boolean(appliedThreshold)} onChange={(event) => setHuVisible(event.target.checked)} />
                      {huSupported ? 'Enable HU thresholding' : 'Enable intensity thresholding'}
                    </label>
                    <p className="imaging-note">
                      {huSupported
                        ? 'Values inside the range keep their CT grayscale. Values outside the range are hidden. Window and level still control brightness.'
                        : 'MRI values are native signal, not Hounsfield units. Values inside the range stay visible in grayscale.'}
                    </p>
                    {huSupported ? (
                      <>
                        <label>Material / tissue
                          <select
                            value={huTissueId || 'custom'}
                            onChange={(event) => {
                              const id = event.target.value;
                              if (id === 'custom') {
                                setHuTissueId('');
                                return;
                              }
                              const tissue = findHuTissuePreset(id);
                              if (!tissue) return;
                              setHuTissueId(id);
                              setHuMin(String(tissue.min));
                              setHuMax(String(tissue.max));
                            }}
                          >
                            <option value="custom">Custom</option>
                            {HU_TISSUE_PRESETS.map((tissue) => (
                              <option key={tissue.id} value={tissue.id}>
                                {tissue.label} ({tissue.rangeLabel} HU)
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="hu-tissue-ref" role="table" aria-label="Standard HU ranges">
                          <div className="hu-tissue-ref__head" role="row">
                            <span role="columnheader">Material / tissue</span>
                            <span role="columnheader">HU range</span>
                          </div>
                          {HU_TISSUE_PRESETS.map((tissue) => (
                            <button
                              key={tissue.id}
                              type="button"
                              role="row"
                              className={`hu-tissue-ref__row${huTissueId === tissue.id ? ' is-active' : ''}`}
                              onClick={() => {
                                setHuTissueId(tissue.id);
                                setHuMin(String(tissue.min));
                                setHuMax(String(tissue.max));
                              }}
                            >
                              <span role="cell">{tissue.label}</span>
                              <span role="cell">{tissue.rangeLabel}</span>
                            </button>
                          ))}
                        </div>
                        {selectedTissue && (
                          <p className="imaging-note">{selectedTissue.use}</p>
                        )}
                      </>
                    ) : (
                      <label>Preset
                        <select
                          defaultValue="Custom"
                          onChange={(event) => {
                            const kind = INTENSITY_PRESETS[event.target.value];
                            const stats = huStats;
                            const vmin = Number(stats?.valueMin);
                            const vmax = Number(stats?.valueMax);
                            if (!kind || !Number.isFinite(vmin) || !Number.isFinite(vmax) || vmax <= vmin) return;
                            const span = vmax - vmin;
                            if (kind === 'lower') {
                              setHuMin(String(Math.round(vmin)));
                              setHuMax(String(Math.round(vmin + span / 3)));
                            } else if (kind === 'upper') {
                              setHuMin(String(Math.round(vmax - span / 3)));
                              setHuMax(String(Math.round(vmax)));
                            } else {
                              setHuMin(String(Math.round(vmin + span / 3)));
                              setHuMax(String(Math.round(vmax - span / 3)));
                            }
                          }}
                        >
                          <option value="Custom">Custom</option>
                          {Object.keys(INTENSITY_PRESETS).map((name) => (
                            <option key={name} value={name}>{name}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div className="imaging-pair">
                      <label>Minimum {unitLabel}
                        <input
                          type="text"
                          inputMode="decimal"
                          value={huMin}
                          onChange={(event) => {
                            setHuTissueId('');
                            setHuMin(event.target.value);
                          }}
                        />
                      </label>
                      <label>Maximum {unitLabel}
                        <input
                          type="text"
                          inputMode="decimal"
                          value={huMax}
                          onChange={(event) => {
                            setHuTissueId('');
                            setHuMax(event.target.value);
                          }}
                        />
                      </label>
                    </div>
                    <label>Threshold display
                      <select value={thresholdWindowMode} onChange={(event) => setThresholdWindowMode(event.target.value)}>
                        <option value="auto">Auto — fit the selected range</option>
                        <option value="manual">Manual center and width</option>
                      </select>
                    </label>
                    {thresholdWindowMode === 'manual' && (
                      <div className="imaging-pair">
                        <label>Display center
                          <input type="text" inputMode="decimal" value={thresholdCenter} onChange={(event) => setThresholdCenter(event.target.value)} />
                        </label>
                        <label>Display width
                          <input type="text" inputMode="decimal" value={thresholdWidth} onChange={(event) => setThresholdWidth(event.target.value)} />
                        </label>
                      </div>
                    )}
                    <div className="imaging-actions">
                      <button type="submit" className="btn-control-secondary">Apply</button>
                      <button type="button" className="btn-control-secondary" onClick={clearThreshold}>Reset</button>
                    </div>
                    {huError && <p className="imaging-note imaging-note--error">{huError}</p>}
                    {appliedThreshold && huVisible && (
                      <p className="imaging-note">
                        Showing {appliedThreshold.low} to {appliedThreshold.high} {unitLabel}. Reset returns the full image. This is not a tissue segmentation.
                      </p>
                    )}
                  </form>
                </section>

                {(viewMode === 'mpr' || viewMode === '3d') && (
                  <section className="imaging-panel__section">
                    <div className="annotation-panel-heading">
                      <div>
                        <h3>Linked cursor</h3>
                      </div>
                    </div>
                    <p className="imaging-note">
                      Axial {(viewMode === '3d' && plane === 'axial' ? index : mprCursor.axial) + 1}/{meta?.plane_counts?.axial || meta?.instance_count || 1}
                      {' · '}Coronal {(viewMode === '3d' && plane === 'coronal' ? index : mprCursor.coronal) + 1}/{meta?.plane_counts?.coronal || 1}
                      {' · '}Sagittal {(viewMode === '3d' && plane === 'sagittal' ? index : mprCursor.sagittal) + 1}/{meta?.plane_counts?.sagittal || 1}
                    </p>
                    <button
                      type="button"
                      className="btn-control-secondary"
                      onClick={() => {
                        const counts = meta?.plane_counts || {
                          axial: meta?.instance_count || 1,
                          coronal: 1,
                          sagittal: 1,
                        };
                        const centered = midCursor(counts);
                        setMprCursor(centered);
                        if (viewMode === '3d') setIndex(centered[plane] || centered.axial || 0);
                      }}
                    >
                      Center all planes
                    </button>
                  </section>
                )}
              </>
            )}

            {inspectorTab === 'ai' && (
              <RadiologyAiPanel
                slide={slide}
                meta={meta}
                viewMode={viewMode}
                plane={plane}
                index={index}
                mprCursor={mprCursor}
                result={neuro}
                busy={neuroBusy}
                error={neuroError}
                onVerified={(body) => setMeta((current) => ({ ...current, modality: body.modality, calibration: body.calibration }))}
                onSegOverlay={setSegOverlay}
                onSegState={setSegJob}
                onRun={async (selection) => {
                  const requestId = neuroReq.current + 1;
                  neuroReq.current = requestId;
                  neuroAbort.current?.abort();
                  const controller = new AbortController();
                  neuroAbort.current = controller;
                  setNeuroBusy(true);
                  setNeuroError('');
                  try {
                    const response = await apiFetch(`${API_BASE_URL}/api/ai/neuromri/predict`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(selection),
                      signal: controller.signal,
                    });
                    const body = await response.json().catch(() => ({}));
                    if (neuroReq.current !== requestId || controller.signal.aborted) return;
                    if (!response.ok) throw new Error(body.detail || 'NeuroMRI could not classify this slice');
                    setNeuro({ ...body, stale: false, selection });
                  } catch (err) {
                    if (err.name === 'AbortError' || neuroReq.current !== requestId) return;
                    setNeuroError(err.message || 'NeuroMRI could not classify this slice');
                  } finally {
                    if (neuroReq.current === requestId && !controller.signal.aborted) setNeuroBusy(false);
                  }
                }}
              />
            )}
          </aside>
        )}
      </div>

      {viewMode === '2d' && count > 1 && (
        <div className="radiology-viewer__slider">
          <button type="button" className="btn-control-secondary" onClick={() => setIndex((value) => {
            const next = Math.max(0, value - 1);
            setMprCursor((cursor) => ({ ...cursor, [plane]: next }));
            return next;
          })} aria-label="Previous slice">Prev</button>
          <input
            type="range"
            min="0"
            max={count - 1}
            value={Math.min(index, count - 1)}
            onChange={(event) => {
              const next = Number(event.target.value);
              setIndex(next);
              setMprCursor((cursor) => ({ ...cursor, [plane]: next }));
            }}
            aria-label="Slice"
          />
          <button type="button" className="btn-control-secondary" onClick={() => setIndex((value) => {
            const next = Math.min(count - 1, value + 1);
            setMprCursor((cursor) => ({ ...cursor, [plane]: next }));
            return next;
          })} aria-label="Next slice">Next</button>
          <span>{Math.min(index + 1, count)} / {count}</span>
        </div>
      )}
    </div>
  );
}
