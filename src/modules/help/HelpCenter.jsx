import { Link } from 'react-router-dom';
import './HelpCenter.css';

const SECTIONS = [
  {
    title: 'Case workspace',
    body: 'Open Workspace from the dashboard to review a case. The left Slides tray lists WSI, DICOM, and NIfTI files. Use Case details for metadata and Report for drafts.',
  },
  {
    title: 'Whole-slide (WSI) viewer',
    body: 'SVS/TIFF and DICOM WSI open in OpenSeadragon. Toolbar: zoom, fit, rotate, flip, Adjust, DIP (including Otsu tissue mask), minimap, trail, bookmarks, annotations, side-by-side, and fullscreen. Findings holds annotations and the Evidence Map. AI insights runs HoVer-Net, KongNet, GrandQC, and CAMELYON when entitled.',
  },
  {
    title: 'Radiology viewer',
    body: 'DICOM stacks and NIfTI volumes open in 2D, MPR, or 3D. Findings controls window/level and thresholds. AI insights lists radiology-workspace models (NeuroMRI, TotalSegmentator, TorchXRayVision on CR/DX or PNG/JPG). 3D settings live in the on-canvas dropdown.',
  },
  {
    title: 'AI workspace visibility',
    body: 'Super Administrators set Visible in workspaces on each AI card (Pathology viewer and/or Radiology viewer). A model only appears in the matching AI insights list.',
  },
  {
    title: 'Evidence Map and report draft',
    body: 'After AI runs, open Findings → Evidence Map → Project, then Accept or Correct findings. Optionally Run fusion. In the Report tab, select verified evidence and Add AI draft. Drafts are review-only, not diagnoses.',
  },
  {
    title: 'TotalSegmentator tips',
    body: 'Requires verified CT or MR, TOTALSEG_PYTHON pointing at Ai models/totalsegmentator/.venv, and nnU-Net weights. CPU runs can take many minutes; job status polling is rate-limit exempt.',
  },
  {
    title: 'Research use only',
    body: 'Vista is a development platform, not a validated diagnostic device. AI overlays and drafts must be reviewed by a qualified pathologist or radiologist before any clinical decision.',
  },
];

export default function HelpCenter() {
  return (
    <main id="main-content" className="help-center">
      <header className="help-center__header">
        <h1>Help Center</h1>
        <p>Short guides for the Vista pathology and radiology workspace.</p>
      </header>
      <div className="help-center__grid">
        {SECTIONS.map((section) => (
          <article key={section.title} className="help-center__card">
            <h2>{section.title}</h2>
            <p>{section.body}</p>
          </article>
        ))}
      </div>
      <p className="help-center__footer">
        <Link to="/" className="btn-primary route-link">Return to dashboard</Link>
        <Link to="/cases" className="btn-control-secondary route-link">Open workspace</Link>
      </p>
    </main>
  );
}
