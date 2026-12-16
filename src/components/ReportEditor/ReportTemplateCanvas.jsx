import { useMemo, useState } from 'react';
import { GripVertical } from 'lucide-react';
import './ReportTemplateCanvas.css';

const FONT_STACK = {
  helvetica: 'Helvetica, Arial, sans-serif',
  times: '"Times New Roman", Times, serif',
  courier: '"Courier New", Courier, monospace',
};

const SAMPLE = {
  patient_name: 'Jane Example',
  patient_id: 'MRN-10428',
  age_sex: '54 years / F',
  accession: 'ACC-2026-0142',
  specimen_type: 'Breast, left, core biopsy',
  collection_date: '12 Mar 2026',
  reported_date: '15 Mar 2026',
  pathologist: 'Dr. A. Pathologist',
  slides: 'A1 - H&E\nA2 - IHC ER',
  specimen_clinical: 'Left breast mass. Clinical history of palpable lesion.',
  gross_description: 'Three tan-white core fragments, 1.2 cm aggregate.',
  microscopic_findings: 'Invasive ductal carcinoma, NST. Intermediate grade.',
  diagnosis: 'Invasive ductal carcinoma, Nottingham grade 2.',
  comments: 'ER positive. HER2 negative. Correlation with imaging advised.',
  findings: '1. Tumor bed annotation on slide A1',
  report_no: 'REP-2026-0001',
  case_no: 'CASE-0142',
  status: 'Draft',
};

function fontStyle(fonts, key, fallbackSize = 12) {
  const cfg = fonts?.[key] || {};
  const rawSize = Number(cfg.size);
  const sizePt = Number.isFinite(rawSize) && rawSize > 0 ? rawSize : fallbackSize;
  // Convert pt → px so size changes are obvious on screen (1pt ≈ 1.333px).
  const sizePx = Math.round(sizePt * 1.333 * 10) / 10;
  const weight = cfg.weight === 'bold' ? 700 : cfg.weight === 'italic' ? 400 : 400;
  return {
    fontFamily: FONT_STACK[cfg.family] || FONT_STACK.helvetica,
    fontSize: `${sizePx}px`,
    fontWeight: weight,
    fontStyle: cfg.weight === 'italic' ? 'italic' : 'normal',
    color: cfg.color || '#304458',
    lineHeight: 1.25,
  };
}

function logoStyle(template) {
  const raw = Number(template?.logo_size);
  const widthMm = Number.isFinite(raw) && raw > 0 ? raw : 28;
  // Preview scale: 1mm ≈ 2.4px on the canvas.
  const widthPx = Math.round(Math.max(24, Math.min(160, widthMm * 2.4)));
  return {
    width: `${widthPx}px`,
    height: 'auto',
    maxHeight: `${Math.round(widthPx * 0.7)}px`,
    objectFit: 'contain',
  };
}

function SectionBlock({
  title,
  body,
  fonts,
  colors,
  highlight = false,
  selected = false,
  onSelect,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) {
  const fill = highlight
    ? (colors?.heading_fill_emphasis || colors?.accent || '#2F6FA2')
    : (colors?.heading_fill || '#E4EFF8');
  return (
    <div
      role="button"
      tabIndex={0}
      className={`rtc-section${highlight ? ' is-highlight' : ''}${selected ? ' is-selected' : ''}`}
      style={{
        borderColor: colors?.border || '#9FBFDA',
        '--rtc-fill': fill,
        '--rtc-head': highlight ? '#ffffff' : (colors?.heading || '#133C68'),
      }}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect?.();
        }
      }}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      {draggable && <span className="rtc-section__grip" aria-hidden="true"><GripVertical size={14} /></span>}
      <div className="rtc-section__head rtc-text" style={fontStyle(fonts, 'heading', 10.5)}>{title}</div>
      <div className="rtc-section__body rtc-text" style={fontStyle(fonts, 'body', 9.5)}>{body}</div>
    </div>
  );
}

/**
 * Live Canva-style report page canvas. Updates as template settings change.
 * Optional drag-reorder when `onReorder` is provided.
 */
function isMeaningful(value) {
  const text = String(value || '').trim();
  if (!text) return false;
  if (text.startsWith('[') && text.endsWith(']') && !text.includes('\n')) return false;
  return true;
}

export default function ReportTemplateCanvas({
  template,
  report = null,
  interactive = true,
  selectedBlockId = null,
  onSelectBlock,
  onReorder,
  className = '',
  /** When true (and report is provided), empty narrative/slide/finding blocks are omitted. */
  hideEmptySections = false,
  /** Optional { org, branch } labels for who this template is scoped to. */
  scopeLabel = null,
}) {
  const [dragIndex, setDragIndex] = useState(null);
  const fonts = template?.fonts || {};
  const colors = template?.colors || {};
  const sections = template?.sections || {};
  const useSample = !hideEmptySections;

  const content = useMemo(() => ({
    specimen_clinical: report?.specimen_clinical || (useSample ? SAMPLE.specimen_clinical : ''),
    gross_description: report?.gross_description || (useSample ? SAMPLE.gross_description : ''),
    microscopic_findings: report?.microscopic_findings || (useSample ? SAMPLE.microscopic_findings : ''),
    diagnosis: report?.diagnosis || (useSample ? SAMPLE.diagnosis : ''),
    comments: report?.comments || (useSample ? SAMPLE.comments : ''),
  }), [report, useSample]);

  const blocks = useMemo(() => {
    const layout = Array.isArray(template?.layout) ? template.layout : [];
    const omitEmpty = hideEmptySections || template?.omit_empty_sections !== false;
    return [...layout]
      .filter((block) => block && block.enabled !== false)
      .filter((block) => {
        if (!omitEmpty || useSample) return true;
        if (block.type === 'section' && block.field) {
          return isMeaningful(content[block.field] ?? report?.[block.field]);
        }
        if (block.type === 'slides_list') {
          return Array.isArray(report?.slides) ? report.slides.length > 0 : true;
        }
        if (block.type === 'findings') {
          return Array.isArray(report?.findings) ? report.findings.length > 0 : true;
        }
        return true;
      })
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [template?.layout, template?.omit_empty_sections, hideEmptySections, useSample, content, report]);

  const handleDragStart = (index) => (event) => {
    if (!onReorder) return;
    setDragIndex(index);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (event) => {
    if (!onReorder) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (targetIndex) => (event) => {
    if (!onReorder) return;
    event.preventDefault();
    const from = dragIndex ?? Number(event.dataTransfer.getData('text/plain'));
    setDragIndex(null);
    if (Number.isNaN(from) || from === targetIndex) return;
    onReorder(from, targetIndex);
  };

  const renderBlock = (block, index) => {
    const blockId = block.id || `${block.type}-${index}`;
    const selected = selectedBlockId === blockId;
    const select = () => onSelectBlock?.(blockId, block);
    const dragProps = onReorder ? {
      draggable: true,
      onDragStart: handleDragStart(index),
      onDragOver: handleDragOver,
      onDrop: handleDrop(index),
      onDragEnd: () => setDragIndex(null),
    } : {};

    if (block.type === 'header') {
      const logoPos = template?.logo_position || 'left';
      return (
        <button
          type="button"
          key={blockId}
          className={`rtc-header rtc-header--${logoPos}${selected ? ' is-selected' : ''}`}
          onClick={select}
          {...dragProps}
        >
          {template?.logo && (
            <img src={template.logo} alt="" className="rtc-header__logo" style={logoStyle(template)} />
          )}
          <div className="rtc-header__titles">
            <div className="rtc-text" style={fontStyle(fonts, 'title', 16)}>{template?.title || 'Surgical Pathology Report'}</div>
            <div className="rtc-text rtc-header__subtitle" style={fontStyle(fonts, 'label', 8)}>
              {template?.subtitle || 'Precision Pathology | Digital Intelligence | Better Care'}
            </div>
          </div>
          <div className="rtc-text rtc-header__meta" style={fontStyle(fonts, 'label', 8)}>
            <div><span>Report No.</span> {report?.id ? `REP-${String(report.id).padStart(6, '0')}` : SAMPLE.report_no}</div>
            <div><span>Case No.</span> {report?.case_id || SAMPLE.case_no}</div>
            <div><span>Status</span> {report?.status || SAMPLE.status}</div>
          </div>
        </button>
      );
    }

    if (block.type === 'patient_info') {
      return (
        <button
          type="button"
          key={blockId}
          className={`rtc-patient${selected ? ' is-selected' : ''}`}
          style={{ borderColor: colors.border || '#9FBFDA' }}
          onClick={select}
          {...dragProps}
        >
          <div
            className="rtc-patient__head rtc-text"
            style={{
              ...fontStyle(fonts, 'heading', 10.5),
              background: colors.heading_fill || '#E4EFF8',
              color: colors.heading || '#133C68',
            }}
          >
            Patient / Case Information
          </div>
          <div className="rtc-patient__grid rtc-text" style={fontStyle(fonts, 'body', 8.5)}>
            <div><span>Patient Name</span>{report?.patient_name || SAMPLE.patient_name}</div>
            <div><span>Specimen Type</span>{report?.specimen_type || SAMPLE.specimen_type}</div>
            <div><span>Patient ID / MRN</span>{report?.patient_identifier || report?.medical_record_number || SAMPLE.patient_id}</div>
            <div><span>Collection Date</span>{report?.collection_date || SAMPLE.collection_date}</div>
            <div><span>Age / Sex</span>{report?.age_sex || SAMPLE.age_sex}</div>
            <div><span>Reported Date</span>{report?.finalized_at || report?.created_at || SAMPLE.reported_date}</div>
            <div><span>Accession No.</span>{report?.case_id || report?.accession || SAMPLE.accession}</div>
            <div><span>Pathologist</span>{report?.reviewer_name || SAMPLE.pathologist}</div>
          </div>
        </button>
      );
    }

    if (block.type === 'slides_list') {
      const slidesBody = Array.isArray(report?.slides) && report.slides.length
        ? report.slides.map((slide) => `${slide.label || 'Slide'} - ${slide.stain || 'Stain not recorded'}`).join('\n')
        : (useSample ? SAMPLE.slides : '');
      if (!useSample && !isMeaningful(slidesBody)) return null;
      return (
        <SectionBlock
          key={blockId}
          title={block.heading || 'Digital Slides Reviewed'}
          body={slidesBody}
          fonts={fonts}
          colors={colors}
          selected={selected}
          onSelect={select}
          {...dragProps}
        />
      );
    }

    if (block.type === 'findings') {
      const findings = Array.isArray(report?.findings) ? report.findings : [];
      if (!findings.length && !useSample) return null;
      if (findings.length) {
        return (
          <div
            key={blockId}
            role="button"
            tabIndex={0}
            className={`rtc-findings${selected ? ' is-selected' : ''}`}
            style={{ borderColor: colors.border || '#9FBFDA' }}
            onClick={select}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                select();
              }
            }}
            {...dragProps}
          >
            <div
              className="rtc-findings__head rtc-text"
              style={{
                ...fontStyle(fonts, 'heading', 10.5),
                background: colors.heading_fill || '#E4EFF8',
                color: colors.heading || '#133C68',
              }}
            >
              {block.heading || 'Linked Findings and Supporting Annotations'}
            </div>
            <div className="rtc-findings__list">
              {findings.map((finding, index) => (
                <article key={finding.id || index} className="rtc-finding-card">
                  {(finding.image_url || finding.annotation_id) && (
                    <div className="rtc-finding-card__visual">
                      {finding.image_url
                        ? <img src={finding.image_url} alt={finding.annotation_label || `Finding ${index + 1}`} />
                        : <div className="rtc-finding-card__empty">Image unavailable</div>}
                      <span>{finding.annotation_label || finding.slide_label || `Finding ${index + 1}`}</span>
                    </div>
                  )}
                  <div className="rtc-finding-card__body rtc-text" style={fontStyle(fonts, 'body', 8.5)}>
                    <strong>Finding {index + 1}</strong>
                    {finding.annotation_source_type && <em>{finding.annotation_source_type}</em>}
                    <p>{finding.text || 'No description recorded.'}</p>
                    {typeof finding.onOpenSlide === 'function' && (
                      <button
                        type="button"
                        className="rtc-finding-card__link"
                        onClick={(event) => {
                          event.stopPropagation();
                          finding.onOpenSlide();
                        }}
                      >
                        Open supporting slide
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        );
      }
      return (
        <SectionBlock
          key={blockId}
          title={block.heading || 'Linked Findings and Supporting Annotations'}
          body={SAMPLE.findings}
          fonts={fonts}
          colors={colors}
          selected={selected}
          onSelect={select}
          {...dragProps}
        />
      );
    }

    if (block.type === 'signoff') {
      return (
        <button
          type="button"
          key={blockId}
          className={`rtc-signoff${selected ? ' is-selected' : ''}`}
          onClick={select}
          {...dragProps}
        >
          <div style={fontStyle(fonts, 'heading', 10)}>Report Sign-off</div>
          <div style={fontStyle(fonts, 'body', 8.5)}>
            Reviewing Pathologist: {report?.reviewer_name || SAMPLE.pathologist}
          </div>
        </button>
      );
    }

    if (block.type === 'footer') {
      return (
        <button
          type="button"
          key={blockId}
          className={`rtc-footer${selected ? ' is-selected' : ''}`}
          style={fontStyle(fonts, 'footer', 7.5)}
          onClick={select}
          {...dragProps}
        >
          {block.text || 'Confidential Medical Record - Intended for authorized clinical use only.'}
        </button>
      );
    }

    if (block.type === 'section' && block.field) {
      const body = content[block.field];
      if (!useSample && !isMeaningful(body)) return null;
      return (
        <SectionBlock
          key={blockId}
          title={block.heading || sections[block.field] || block.field}
          body={isMeaningful(body) ? body : (useSample ? 'Not recorded.' : '')}
          fonts={fonts}
          colors={colors}
          highlight={Boolean(block.highlight || block.field === 'diagnosis')}
          selected={selected}
          onSelect={select}
          {...dragProps}
        />
      );
    }

    return null;
  };

  const stageClass = [
    'rtc-stage',
    interactive ? '' : 'rtc-stage--readonly',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={stageClass}>
      <div className="rtc-stage__label">
        <span>{interactive ? 'Live design' : 'Report preview'}</span>
        {interactive && onReorder && <small>Drag blocks to reorder · sample content until saved to a case report</small>}
        {interactive && !onReorder && <small>Sample content — case Preview uses live report data</small>}
      </div>
      {scopeLabel?.org && (
        <div className="rtc-scope" aria-label="Template audience">
          <span>For</span>
          <strong>{scopeLabel.org}</strong>
          {scopeLabel.branch && (
            <>
              <span aria-hidden="true">·</span>
              <strong>{scopeLabel.branch}</strong>
            </>
          )}
        </div>
      )}
      <div className="rtc-page" style={{ '--rtc-accent': colors.accent || '#CA3D33' }}>
        {blocks.map((block, index) => renderBlock(block, index))}
        {!blocks.length && (
          <p className="rtc-empty">Enable at least one layout block to preview the report design.</p>
        )}
      </div>
    </div>
  );
}
