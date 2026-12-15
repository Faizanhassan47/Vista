import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, Download, FileEdit, FileText, GitBranch, Lock, Plus, Sparkles, Trash2, UserRound } from 'lucide-react';
import './ReportEditor.css';
import { API_BASE_URL as API } from '../../config';
import { apiFetch } from '../../api';
import { adminApi } from '../../api/pages/admin';
import useUnsavedChanges from '../../hooks/useUnsavedChanges';
import Modal from '../Modal/Modal';
import { reportService } from '../../services/reportService';
import { platformService } from '../../services/platformService';
import Tabs from '../Tabs/Tabs';
import { useAuth } from '../../modules/auth/AuthProvider';
import { canWriteClinicalRecord, SUPER_ADMIN_ROLE } from '../../config/roles';

function Field({ label, children, className = '' }) {
  return (
    <label className={`field-group ${className}`.trim()}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

const FALLBACK_TEMPLATE = {
  id: null,
  name: 'Surgical Pathology Report',
  sections: {
    specimen_clinical: 'Clinical history / specimen submitted',
    gross_description: 'Gross description',
    microscopic_findings: 'Microscopic description',
    diagnosis: 'Final diagnosis',
    comments: 'Special studies, AI-assisted review summary, comments and recommendations',
  },
};

export default function ReportEditor({ selectedCase, selectSlide, setMessage, onReportFinalized }) {
  const { user } = useAuth();
  const canEdit = canWriteClinicalRecord(user?.role);
  const isSuperAdmin = user?.role === SUPER_ADMIN_ROLE;
  const reviewerName = user?.display_name || user?.username || '';
  const [isDirty, setIsDirty] = useState(false);
  const [reports, setReports] = useState([]);
  const [currentDraft, setCurrentDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState(canEdit ? 'edit' : 'preview');
  const [confirmFinalize, setConfirmFinalize] = useState(false);
  const [annotationsBySlide, setAnnotationsBySlide] = useState({});
  const [templateVersion, setTemplateVersion] = useState(0);
  const [aiDraftVersion, setAiDraftVersion] = useState(0);
  const [isGeneratingAiDraft, setIsGeneratingAiDraft] = useState(false);
  const [availableTemplates, setAvailableTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [organizations, setOrganizations] = useState([]);
  const [branches, setBranches] = useState([]);
  const [filterOrgId, setFilterOrgId] = useState(user?.org_num != null ? String(user.org_num) : '');
  const [filterBranchId, setFilterBranchId] = useState(user?.branch_num != null ? String(user.branch_num) : '');
  useUnsavedChanges(isDirty);

  const userOrgLabel = useMemo(() => {
    if (user?.org_num == null) return 'Not assigned';
    const match = organizations.find((item) => String(item.organization_number) === String(user.org_num));
    return match?.organization_name
      || user.organization_name
      || `Organization #${user.org_num}`;
  }, [organizations, user]);

  const userBranchLabel = useMemo(() => {
    if (user?.branch_num == null) return 'Whole organization';
    const match = branches.find((item) => String(item.branch_number) === String(user.branch_num));
    return match?.branch_name
      || user.branch_name
      || `Branch #${user.branch_num}`;
  }, [branches, user]);

  const filterBranches = useMemo(
    () => branches.filter((item) => String(item.organization_number) === String(filterOrgId || '')),
    [branches, filterOrgId],
  );

  const visibleTemplates = useMemo(() => {
    if (!isSuperAdmin) return availableTemplates;
    return availableTemplates.filter((item) => {
      if (filterOrgId && item.org_id != null && String(item.org_id) !== String(filterOrgId)) return false;
      if (filterBranchId && item.branch_id != null && String(item.branch_id) !== String(filterBranchId)) return false;
      return true;
    });
  }, [availableTemplates, isSuperAdmin, filterOrgId, filterBranchId]);

  const fetchReports = useCallback(async () => {
    if (!selectedCase) return;
    try {
      const response = await apiFetch(`${API}/api/cases/${selectedCase.id}/reports`);
      if (!response.ok) throw new Error('Could not load reports');
      const data = await response.json();
      setReports(data);
      setCurrentDraft(data.find((report) => report.status === 'Draft') || null);
    } catch (error) {
      setMessage({ text: error.message, type: 'error' });
    }
  }, [selectedCase, setMessage]);

  useEffect(() => {
    let mounted = true;
    if (!selectedCase) return undefined;
    (async () => {
      try {
        const response = await apiFetch(`${API}/api/cases/${selectedCase.id}/reports`);
        if (!mounted) return;
        if (!response.ok) throw new Error('Could not load reports');
        const data = await response.json();
        if (mounted) {
          setReports(data);
          const draft = data.find((report) => report.status === 'Draft') || null;
          setCurrentDraft(draft);
          if (draft?.template_id) setSelectedTemplateId(String(draft.template_id));
        }
      } catch (error) {
        if (mounted) setMessage({ text: error.message, type: 'error' });
      }
    })();
    return () => { mounted = false; };
  }, [selectedCase, setMessage]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const rows = await platformService.reportTemplates();
        if (!mounted) return;
        setAvailableTemplates(Array.isArray(rows) ? rows : []);
      } catch {
        if (mounted) setAvailableTemplates([]);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    let mounted = true;
    (async () => {
      try {
        const [orgRows, branchRows] = await Promise.all([
          adminApi.organizations(),
          adminApi.organizationBranches(),
        ]);
        if (!mounted) return;
        setOrganizations(Array.isArray(orgRows) ? orgRows : []);
        setBranches(Array.isArray(branchRows) ? branchRows : []);
      } catch {
        if (mounted) {
          setOrganizations([]);
          setBranches([]);
        }
      }
    })();
    return () => { mounted = false; };
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!currentDraft) return;
    if (currentDraft.template_id) {
      setSelectedTemplateId(String(currentDraft.template_id));
      return;
    }
    if (!selectedTemplateId && visibleTemplates.length) {
      setSelectedTemplateId(String(visibleTemplates[0].id));
    }
  }, [currentDraft, visibleTemplates, selectedTemplateId]);

  useEffect(() => {
    if (!selectedTemplateId) return;
    if (visibleTemplates.some((item) => String(item.id) === String(selectedTemplateId))) return;
    setSelectedTemplateId(visibleTemplates[0] ? String(visibleTemplates[0].id) : '');
  }, [visibleTemplates, selectedTemplateId]);

  const activeTemplate = useMemo(() => {
    const match = visibleTemplates.find((item) => String(item.id) === String(selectedTemplateId))
      || availableTemplates.find((item) => String(item.id) === String(selectedTemplateId));
    if (!match) {
      return {
        ...FALLBACK_TEMPLATE,
        title: FALLBACK_TEMPLATE.name,
        subtitle: 'Precision Pathology | Digital Intelligence | Better Care',
        logo: null,
        logo_position: 'left',
        fonts: {
          title: { family: 'helvetica', size: 16, weight: 'bold', color: '#133C68' },
          heading: { family: 'helvetica', size: 10.5, weight: 'bold', color: '#133C68' },
          body: { family: 'helvetica', size: 9.5, weight: 'normal', color: '#304458' },
        },
        colors: {
          heading: '#133C68',
          heading_fill: '#E4EFF8',
          accent: '#CA3D33',
          border: '#9FBFDA',
        },
        layout: [
          { id: 'header', type: 'header', enabled: true, order: 1 },
          { id: 'patient_block', type: 'patient_info', enabled: true, order: 2 },
          { id: 'specimen_clinical', type: 'section', field: 'specimen_clinical', enabled: true, order: 3 },
          { id: 'slides', type: 'slides_list', enabled: true, order: 4 },
          { id: 'gross_description', type: 'section', field: 'gross_description', enabled: true, order: 5 },
          { id: 'microscopic_findings', type: 'section', field: 'microscopic_findings', enabled: true, order: 6 },
          { id: 'diagnosis', type: 'section', field: 'diagnosis', highlight: true, enabled: true, order: 7 },
          { id: 'comments', type: 'section', field: 'comments', enabled: true, order: 8 },
          { id: 'findings', type: 'findings', enabled: true, order: 9 },
          { id: 'signoff', type: 'signoff', enabled: true, order: 10 },
          { id: 'footer', type: 'footer', enabled: true, order: 11 },
        ],
      };
    }
    const tj = match.template_json || {};
    const sections = tj.sections || match.sections || FALLBACK_TEMPLATE.sections;
    return {
      id: match.id,
      name: match.template_name || match.name || FALLBACK_TEMPLATE.name,
      title: tj.title || match.template_name || match.name || FALLBACK_TEMPLATE.name,
      subtitle: tj.subtitle || 'Precision Pathology | Digital Intelligence | Better Care',
      logo: tj.logo || null,
      logo_position: tj.logo_position || 'left',
      fonts: tj.fonts || {},
      colors: tj.colors || {},
      sections: typeof sections === 'object' && !Array.isArray(sections) ? sections : FALLBACK_TEMPLATE.sections,
      layout: Array.isArray(tj.layout) ? tj.layout : [],
    };
  }, [visibleTemplates, availableTemplates, selectedTemplateId]);

  const applyTemplate = () => {
    if (!currentDraft) return;
    setCurrentDraft((draft) => ({
      ...draft,
      template_id: activeTemplate.id ?? draft.template_id ?? null,
      ...Object.fromEntries(
        Object.entries(activeTemplate.sections).map(([field, heading]) => [
          field,
          draft[field] || `[${String(heading).toUpperCase()}]\n`,
        ]),
      ),
    }));
    setTemplateVersion((current) => current + 1);
    setIsDirty(true);
    setMessage({ text: `${activeTemplate.name} applied.`, type: 'success' });
  };

  const mergeAiField = (currentValue, nextValue) => {
    const current = String(currentValue || '').trim();
    const next = String(nextValue || '').trim();
    if (!next) return currentValue || '';
    const isTemplatePrompt = /^\[[^\]]+\]$/.test(current);
    if (!current || isTemplatePrompt) return next;
    if (current.includes(next)) return current;
    return `${current}\n\n${next}`;
  };

  const insertAiMicroscopicDraft = async () => {
    if (!currentDraft || isGeneratingAiDraft) return;
    setIsGeneratingAiDraft(true);
    try {
      const result = await reportService.aiMicroscopicDraft(selectedCase.id);
      setCurrentDraft((draft) => ({
        ...draft,
        specimen_clinical: mergeAiField(draft.specimen_clinical, result.specimen_clinical),
        gross_description: mergeAiField(draft.gross_description, result.gross_description),
        microscopic_findings: mergeAiField(draft.microscopic_findings, result.microscopic_findings),
        diagnosis: mergeAiField(draft.diagnosis, result.diagnosis),
        comments: mergeAiField(draft.comments, result.comments),
      }));
      setAiDraftVersion((current) => current + 1);
      setIsDirty(true);
      setMessage({
        text: `AI draft added from ${result.result_count} completed model run${result.result_count === 1 ? '' : 's'}. Review Specimen/clinical details, Gross description, Microscopic findings, Diagnosis, and Comments before finalizing.`,
        type: 'success',
      });
    } catch (error) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setIsGeneratingAiDraft(false);
    }
  };

  const createDraft = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const response = await apiFetch(`${API}/api/cases/${selectedCase.id}/reports`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not create draft');
      await fetchReports();
      setActiveTab('edit');
      setMessage({ text: 'Draft report is ready.', type: 'success' });
    } catch (error) { setMessage({ text: error.message, type: 'error' }); }
    finally { setBusy(false); }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!currentDraft || busy) return;
    setBusy(true);
    const form = event.currentTarget;
    const findings = currentDraft.findings.map((finding, index) => ({
      ...finding,
      text: form[`finding_${index}_text`]?.value || '',
      slide_id: form[`finding_${index}_slide`]?.value ? Number(form[`finding_${index}_slide`].value) : null,
      annotation_id: form[`finding_${index}_annotation`]?.value ? Number(form[`finding_${index}_annotation`].value) : null,
      sort_order: index,
    }));
    const payload = {
      specimen_clinical: form.specimen_clinical.value,
      gross_description: form.gross_description.value,
      microscopic_findings: form.microscopic_findings.value,
      diagnosis: form.diagnosis.value,
      comments: form.comments.value,
      reviewer_name: reviewerName,
      template_id: selectedTemplateId ? Number(selectedTemplateId) : null,
      findings,
    };
    try {
      const response = await apiFetch(`${API}/api/reports/${currentDraft.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to save report');
      await fetchReports();
      setIsDirty(false);
      setMessage({ text: 'Draft saved.', type: 'success' });
    } catch (error) { setMessage({ text: error.message, type: 'error' }); }
    finally { setBusy(false); }
  };

  const loadAnnotations = async (slideId) => {
    if (!slideId || annotationsBySlide[slideId]) return;
    try {
      const response = await apiFetch(`${API}/api/slides/${slideId}/annotations`);
      if (response.ok) {
        const items = await response.json();
        setAnnotationsBySlide((current) => ({ ...current, [slideId]: items }));
      }
    } catch { /* A missing annotation list should not block report editing. */ }
  };

  const updateFindingSlide = (index, slideId) => {
    setCurrentDraft((draft) => ({
      ...draft, findings: draft.findings.map((finding, itemIndex) => itemIndex === index
        ? { ...finding, slide_id: slideId ? Number(slideId) : '', annotation_id: '' } : finding)
    }));
    setIsDirty(true);
    loadAnnotations(slideId);
  };

  useEffect(() => {
    const report = reports.find((item) => item.status === 'Finalized') || currentDraft;
    report?.findings?.forEach((finding) => {
      if (finding.slide_id) loadAnnotations(finding.slide_id);
    });
  }, [currentDraft, reports]);

  const finalizeReport = async () => {
    if (!currentDraft || busy) return;
    setBusy(true);
    try {
      const response = await apiFetch(`${API}/api/reports/${currentDraft.id}/finalize`, { method: 'POST' });
      if (!response.ok) throw new Error((await response.json()).detail || 'Could not finalize report');
      await fetchReports();
      await onReportFinalized?.();
      setIsDirty(false);
      setActiveTab('versions');
      setConfirmFinalize(false);
      setMessage({ text: 'Report finalized.', type: 'success' });
    } catch (error) { setMessage({ text: error.message, type: 'error' }); }
    finally { setBusy(false); }
  };

  const activeReport = reports.find((report) => report.status === 'Finalized') || currentDraft;
  const draftStatus = currentDraft?.status || 'Draft';

  return (
    <section className="report-panel" aria-labelledby="report-heading">
      <header className="report-header">
        <div className="report-heading">
          <span className="report-heading__icon" aria-hidden="true"><FileText size={18} /></span>
          <div>
            <div className="report-heading__title-row">
              <h3 id="report-heading">Case report</h3>
              {currentDraft && <span className={`report-status-chip report-status-chip--${draftStatus.toLowerCase()}`}>{draftStatus}</span>}
            </div>
            <p>Draft, review and finalize the clinical record for this case.</p>
          </div>
        </div>
        {!currentDraft && canEdit && (
          <button type="button" className="btn-primary" onClick={createDraft} disabled={busy}>
            <Plus size={16} /> New draft
          </button>
        )}
      </header>

      <Tabs
        className="report-tabs"
        ariaLabel="Report sections"
        value={activeTab}
        onChange={setActiveTab}
        items={(canEdit ? ['edit', 'preview', 'versions'] : ['preview', 'versions']).map((tab) => ({
          value: tab,
          label: tab[0].toUpperCase() + tab.slice(1),
          disabled: tab !== 'versions' && !activeReport,
        }))}
      />

      {canEdit && activeTab === 'edit' && currentDraft && (
        <form
          key={`${currentDraft.id}-${templateVersion}-${aiDraftVersion}`}
          className="report-form"
          onSubmit={handleUpdate}
          onChange={() => setIsDirty(true)}
        >
          <div className="report-meta-strip">
            <div className="report-template-pill">
              <span>Template</span>
              {visibleTemplates.length ? (
                <select
                  aria-label="Report template"
                  value={selectedTemplateId}
                  onChange={(event) => {
                    setSelectedTemplateId(event.target.value);
                    setIsDirty(true);
                  }}
                >
                  {visibleTemplates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.template_name || item.name}
                    </option>
                  ))}
                </select>
              ) : (
                <strong>{activeTemplate.name}</strong>
              )}
            </div>
            {isSuperAdmin ? (
              <>
                <label className="report-scope-field">
                  <span>Organization</span>
                  <select
                    aria-label="Organization"
                    value={filterOrgId}
                    onChange={(event) => {
                      setFilterOrgId(event.target.value);
                      setFilterBranchId('');
                    }}
                  >
                    <option value="">All organizations</option>
                    {organizations.map((org) => (
                      <option key={org.id || org.organization_number} value={org.organization_number}>
                        {org.organization_name} (#{org.organization_number})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="report-scope-field">
                  <span>Branch</span>
                  <select
                    aria-label="Branch"
                    value={filterBranchId}
                    onChange={(event) => setFilterBranchId(event.target.value)}
                    disabled={!filterOrgId}
                  >
                    <option value="">Whole organization</option>
                    {filterBranches.map((branch) => (
                      <option key={branch.id || branch.branch_number} value={branch.branch_number}>
                        {branch.branch_name} (#{branch.branch_number})
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <div className="report-reviewer-lock" title="Organization is set from your account">
                  <Building2 size={15} aria-hidden="true" />
                  <div>
                    <span>Organization</span>
                    <strong>{userOrgLabel}</strong>
                  </div>
                  <Lock size={13} aria-hidden="true" />
                </div>
                <div className="report-reviewer-lock" title="Branch is set from your account">
                  <GitBranch size={15} aria-hidden="true" />
                  <div>
                    <span>Branch</span>
                    <strong>{userBranchLabel}</strong>
                  </div>
                  <Lock size={13} aria-hidden="true" />
                </div>
              </>
            )}
            <div className="report-reviewer-lock" title="Reviewer is set from the signed-in account">
              <UserRound size={15} aria-hidden="true" />
              <div>
                <span>Reviewer</span>
                <strong>{reviewerName || 'Not signed in'}</strong>
              </div>
              <Lock size={13} aria-hidden="true" />
              <input type="hidden" name="reviewer_name" value={reviewerName} readOnly />
            </div>
            <button type="button" className="btn-control-secondary" onClick={applyTemplate}>
              Apply template
            </button>
          </div>

          <section className="report-section" aria-labelledby="report-clinical-heading">
            <header className="report-section__header">
              <h4 id="report-clinical-heading">Clinical narrative</h4>
              <p>Specimen context and descriptive findings.</p>
            </header>
            <div className="report-field-grid">
              <Field label="Specimen and clinical details">
                <textarea name="specimen_clinical" defaultValue={currentDraft.specimen_clinical} rows={4} placeholder="Clinical history / specimen submitted" />
              </Field>
              <Field label="Gross description">
                <textarea name="gross_description" defaultValue={currentDraft.gross_description} rows={4} placeholder="Gross description" />
              </Field>
              <Field
                className="report-field--wide"
                label={(
                  <span className="report-field-label-row">
                    Microscopic findings
                    <button type="button" className="btn-control-secondary" onClick={insertAiMicroscopicDraft} disabled={isGeneratingAiDraft}>
                      <Sparkles size={13} aria-hidden="true" />
                      {isGeneratingAiDraft ? 'Generating…' : 'Add AI draft'}
                    </button>
                  </span>
                )}
              >
                <textarea name="microscopic_findings" defaultValue={currentDraft.microscopic_findings} rows={5} placeholder="Microscopic description" />
              </Field>
            </div>
          </section>

          <section className="report-section report-section--diagnosis" aria-labelledby="report-diagnosis-heading">
            <header className="report-section__header">
              <h4 id="report-diagnosis-heading">Diagnosis & comments</h4>
              <p>Final interpretation and supporting notes.</p>
            </header>
            <div className="report-field-grid report-field-grid--diagnosis">
              <Field className="report-field--emphasis" label="Diagnosis">
                <textarea name="diagnosis" defaultValue={currentDraft.diagnosis} rows={5} placeholder="Final diagnosis" required />
              </Field>
              <Field label="Comments">
                <textarea name="comments" defaultValue={currentDraft.comments} rows={5} placeholder="Special studies, IHC, recommendations" />
              </Field>
            </div>
          </section>

          <section className="report-findings" aria-labelledby="report-findings-heading">
            <header>
              <div>
                <h4 id="report-findings-heading">Linked findings</h4>
                <p>Attach each finding to a slide or annotation.</p>
              </div>
              <button
                type="button"
                className="btn-control-secondary"
                onClick={() => {
                  setCurrentDraft((draft) => ({ ...draft, findings: [...draft.findings, { text: '', slide_id: '', annotation_id: '' }] }));
                  setIsDirty(true);
                }}
              >
                <Plus size={14} /> Add finding
              </button>
            </header>
            {!currentDraft.findings.length && <p className="report-empty">No linked findings yet.</p>}
            {currentDraft.findings.map((finding, index) => (
              <div className="finding-row" key={`${finding.id || 'new'}-${index}`}>
                <textarea
                  name={`finding_${index}_text`}
                  defaultValue={finding.text}
                  placeholder={`Finding ${index + 1}`}
                  rows={2}
                  required
                  aria-label={`Finding ${index + 1}`}
                />
                <select
                  name={`finding_${index}_slide`}
                  value={finding.slide_id || ''}
                  onChange={(event) => updateFindingSlide(index, event.target.value)}
                  aria-label={`Slide for finding ${index + 1}`}
                >
                  <option value="">No slide</option>
                  {selectedCase.slides.map((slide) => <option key={slide.id} value={slide.id}>{slide.label}</option>)}
                </select>
                <select
                  name={`finding_${index}_annotation`}
                  defaultValue={finding.annotation_id || ''}
                  disabled={!finding.slide_id}
                  aria-label={`Annotation for finding ${index + 1}`}
                >
                  <option value="">No annotation</option>
                  {(annotationsBySlide[finding.slide_id] || []).map((annotation) => (
                    <option key={annotation.id} value={annotation.id}>{annotation.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-button icon-button--danger"
                  aria-label={`Remove finding ${index + 1}`}
                  onClick={() => {
                    setCurrentDraft((draft) => ({ ...draft, findings: draft.findings.filter((_, itemIndex) => itemIndex !== index) }));
                    setIsDirty(true);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </section>

          <footer className="report-actions">
            <span className={isDirty ? 'save-state save-state--dirty' : 'save-state'}>
              {isDirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
            <button type="submit" className="btn-primary" disabled={busy}>
              <FileEdit size={16} /> {busy ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className="btn-success" onClick={() => setConfirmFinalize(true)} disabled={busy || isDirty}>
              <CheckCircle2 size={16} /> Finalize
            </button>
          </footer>
        </form>
      )}

      {canEdit && activeTab === 'edit' && !currentDraft && (
        <div className="report-empty-state">
          <FileText size={28} />
          <h4>No draft report</h4>
          <p>Create a draft to begin documenting this case.</p>
        </div>
      )}
      {!canEdit && !activeReport && activeTab === 'preview' && (
        <div className="report-empty-state">
          <FileText size={28} />
          <h4>No report</h4>
          <p>A pathologist prepares the report for this case.</p>
        </div>
      )}

      {activeTab === 'preview' && activeReport && (
        <article className="report-preview report-preview--surgical">
          <header>
            <p>Digital Pathology</p>
            <h2>Pathology report</h2>
            <span>Case {selectedCase.case_id} · Version {activeReport.version} · {activeReport.status} · {activeTemplate.name}</span>
          </header>
          <div className="surgical-preview-header">
            <div className="surgical-preview-brand"><span>{activeTemplate.name}</span></div>
            <div className="surgical-preview-title">
              <h2>{activeTemplate.title || activeTemplate.name}</h2>
              <span>{activeTemplate.subtitle || 'Precision Pathology | Digital Intelligence | Better Care'}</span>
            </div>
            <dl>
              <div><dt>Report No.</dt><dd>REP-{String(activeReport.id).padStart(6, '0')}</dd></div>
              <div><dt>Case No.</dt><dd>{selectedCase.case_id}</dd></div>
              <div><dt>Report Date</dt><dd>{activeReport.finalized_at || activeReport.created_at || 'Not recorded'}</dd></div>
              <div><dt>Status</dt><dd>{activeReport.status}</dd></div>
            </dl>
          </div>
          <section className="report-patient-case">
            <h3>Patient / Case Information</h3>
            <dl>
              <div>
                <dt>Patient name</dt>
                <dd>{activeReport.patient_name || selectedCase.patient_name || activeReport.patient_identifier || selectedCase.patient_identifier || selectedCase.patient_id || 'Not recorded'}</dd>
              </div>
              <div><dt>Specimen type</dt><dd>{selectedCase.specimen_type || selectedCase.description || 'Not recorded'}</dd></div>
              <div><dt>Accession / case no.</dt><dd>{selectedCase.case_id}</dd></div>
              <div><dt>Pathologist</dt><dd>{activeReport.reviewer_name || selectedCase.reviewer || 'Not assigned'}</dd></div>
            </dl>
          </section>
          {[
            [activeTemplate.sections?.specimen_clinical || 'Clinical History / Specimen Submitted', activeReport.specimen_clinical],
            [activeTemplate.sections?.gross_description || 'Gross Description', activeReport.gross_description],
            [activeTemplate.sections?.microscopic_findings || 'Microscopic Description', activeReport.microscopic_findings],
            [activeTemplate.sections?.diagnosis || 'Final Diagnosis', activeReport.diagnosis],
            [activeTemplate.sections?.comments || 'Special Studies / IHC / Biomarkers', activeReport.comments],
          ]
            .filter(([, value]) => {
              const text = String(value || '').trim();
              if (!text) return false;
              if (text.startsWith('[') && text.endsWith(']') && !text.includes('\n')) return false;
              return true;
            })
            .map(([title, value]) => (
              <section key={title} className={String(title).toLowerCase().includes('diagnosis') ? 'report-preview__diagnosis' : ''}>
                <h3>{title}</h3>
                <p>{value}</p>
              </section>
            ))}
          {!!activeReport.findings?.length && (
            <section>
              <h3>Linked findings</h3>
              <div className="report-finding-list">
                {activeReport.findings.map((finding, index) => {
                  const slide = selectedCase.slides.find((item) => item.id === finding.slide_id);
                  const annotation = (annotationsBySlide[finding.slide_id] || []).find((item) => item.id === finding.annotation_id);
                  const annotationLabel = finding.annotation_label || annotation?.label || (finding.annotation_id ? `Annotation ${finding.annotation_id}` : 'Slide reference');
                  const annotationSource = finding.annotation_source_type || annotation?.source_type || '';
                  return (
                    <article className="report-finding-card" key={finding.id || index}>
                      {finding.annotation_id && (
                        <div className="report-finding-visual">
                          {slide?.image_url || slide?.thumbnail_url
                            ? <img src={slide.image_url || slide.thumbnail_url} alt={`Supporting image for ${annotationLabel}`} />
                            : <div className="report-finding-image-empty">Image unavailable</div>}
                          <span className="report-finding-label">{annotationLabel}</span>
                        </div>
                      )}
                      <div className="report-finding-content">
                        <strong>Finding {index + 1}</strong>
                        {annotationSource && <span className="report-finding-source">{annotationSource}</span>}
                        <p>{finding.text || 'No description recorded.'}</p>
                        {slide && <button type="button" className="text-action" onClick={() => selectSlide(slide)}>Open supporting slide</button>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          <footer>
            <span>Reviewer: {activeReport.reviewer_name || 'Not assigned'}</span>
            <button type="button" className="btn-primary" onClick={() => window.location.assign(`${API}/api/reports/${activeReport.id}/pdf`)}>
              <Download size={16} /> Export
            </button>
          </footer>
        </article>
      )}

      {activeTab === 'versions' && (
        <div className="report-versions">
          {!reports.length ? (
            <p className="report-empty">No report versions exist.</p>
          ) : reports.map((report) => (
            <article key={report.id}>
              <div>
                <strong>Version {report.version}</strong>
                <span className={`report-status report-status--${report.status.toLowerCase()}`}>{report.status}</span>
              </div>
              <p>{report.reviewer_name || 'No reviewer'} · {report.finalized_at || report.created_at}</p>
              {report.status === 'Finalized' && (
                <button type="button" className="btn-control-secondary" onClick={() => window.location.assign(`${API}/api/reports/${report.id}/pdf`)}>
                  <Download size={15} /> Export
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={confirmFinalize}
        title="Finalize report"
        onClose={() => setConfirmFinalize(false)}
        footer={(
          <>
            <button type="button" className="modal-button modal-button--secondary" onClick={() => setConfirmFinalize(false)}>Cancel</button>
            <button type="button" className="modal-button modal-button--primary" onClick={finalizeReport} disabled={busy}>
              {busy ? 'Finalizing…' : 'Finalize report'}
            </button>
          </>
        )}
      >
        <p className="confirmation-copy">Finalized versions become read-only. Confirm that the report has been reviewed and is ready to publish.</p>
      </Modal>
    </section>
  );
}
