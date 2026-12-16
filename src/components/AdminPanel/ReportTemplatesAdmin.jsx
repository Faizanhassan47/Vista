import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, FileText, GitBranch, Lock, Plus, Pencil, Trash2, ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { platformService } from '../../services/platformService';
import { adminApi } from '../../api/pages/admin';
import { useAuth } from '../../modules/auth/AuthProvider';
import { SUPER_ADMIN_ROLE, SYSTEM_ADMIN_ROLE } from '../../config/roles';
import Modal from '../Modal/Modal';
import ReportTemplateCanvas from '../ReportEditor/ReportTemplateCanvas';
import './ReportTemplatesAdmin.css';

const EMPTY_FORM = {
  template_name: 'Surgical Pathology Report',
  title: 'Surgical Pathology Report',
  subtitle: 'Precision Pathology | Digital Intelligence | Better Care',
  org_id: '',
  branch_id: '',
  logo: null,
  logo_position: 'left',
  logo_size: 28,
  fonts: {
    title: { family: 'helvetica', size: 16, weight: 'bold', color: '#133C68' },
    heading: { family: 'helvetica', size: 10.5, weight: 'bold', color: '#133C68' },
    body: { family: 'helvetica', size: 9.5, weight: 'normal', color: '#304458' },
    label: { family: 'helvetica', size: 8.5, weight: 'normal', color: '#64748B' },
  },
  colors: {
    heading: '#133C68',
    heading_fill: '#E4EFF8',
    heading_fill_emphasis: '#CA3D33',
    accent: '#CA3D33',
    border: '#9FBFDA',
  },
  sections: {
    specimen_clinical: 'Clinical history / specimen submitted',
    gross_description: 'Gross description',
    microscopic_findings: 'Microscopic description',
    diagnosis: 'Final diagnosis',
    comments: 'Special studies, IHC, comments and recommendations',
  },
  layout: [
    { id: 'header', type: 'header', enabled: true, order: 1, label: 'Header / logo / title' },
    { id: 'patient_block', type: 'patient_info', enabled: true, order: 2, label: 'Patient / case info' },
    { id: 'specimen_clinical', type: 'section', field: 'specimen_clinical', enabled: true, order: 3, label: 'Specimen & clinical' },
    { id: 'slides', type: 'slides_list', enabled: true, order: 4, label: 'Slides list' },
    { id: 'gross_description', type: 'section', field: 'gross_description', enabled: true, order: 5, label: 'Gross description' },
    { id: 'microscopic_findings', type: 'section', field: 'microscopic_findings', enabled: true, order: 6, label: 'Microscopic findings' },
    { id: 'diagnosis', type: 'section', field: 'diagnosis', highlight: true, enabled: true, order: 7, label: 'Diagnosis' },
    { id: 'comments', type: 'section', field: 'comments', enabled: true, order: 8, label: 'Comments' },
    { id: 'findings', type: 'findings', enabled: true, order: 9, label: 'Linked findings' },
    { id: 'signoff', type: 'signoff', enabled: true, order: 10, label: 'Sign-off' },
    { id: 'footer', type: 'footer', enabled: true, order: 11, label: 'Footer' },
  ],
};

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ReportTemplatesAdmin({
  organizations: organizationsProp = [],
  branches: branchesProp = [],
  /** Optional live case/report payload so Live Design matches Case Preview. */
  previewReport = null,
  onSaved,
}) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === SUPER_ADMIN_ROLE;
  const isSystemAdmin = user?.role === SYSTEM_ADMIN_ROLE;
  const [templates, setTemplates] = useState([]);
  const [organizations, setOrganizations] = useState(organizationsProp);
  const [branches, setBranches] = useState(branchesProp);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [listDragIndex, setListDragIndex] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await platformService.reportTemplates(undefined, { includeInactive: true });
      setTemplates(Array.isArray(rows) ? rows : []);
    } catch (error) {
      toast.error(error.message || 'Could not load report templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    setOrganizations(organizationsProp);
  }, [organizationsProp]);

  useEffect(() => {
    setBranches(branchesProp);
  }, [branchesProp]);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    if (organizationsProp.length || branchesProp.length) return undefined;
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
        /* org/branch lists are only needed for Super Admin scoping */
      }
    })();
    return () => { mounted = false; };
  }, [isSuperAdmin, organizationsProp.length, branchesProp.length]);

  const orgBranches = useMemo(
    () => branches.filter((item) => String(item.organization_number) === String(form.org_id || '')),
    [branches, form.org_id],
  );

  const lockedOrgLabel = useMemo(() => {
    if (user?.org_num == null) return 'Not assigned';
    const match = organizations.find((item) => String(item.organization_number) === String(user.org_num));
    return match
      ? `${match.organization_name} (#${match.organization_number})`
      : (user.organization_name ? `${user.organization_name} (#${user.org_num})` : `Organization #${user.org_num}`);
  }, [organizations, user]);

  const lockedBranchLabel = useMemo(() => {
    if (user?.branch_num == null) return 'Whole organization';
    const match = branches.find((item) => String(item.branch_number) === String(user.branch_num));
    return match
      ? `${match.branch_name} (#${match.branch_number})`
      : (user.branch_name ? `${user.branch_name} (#${user.branch_num})` : `Branch #${user.branch_num}`);
  }, [branches, user]);

  const selectedScopeLabel = useMemo(() => {
    if (!isSuperAdmin) {
      return { org: lockedOrgLabel, branch: lockedBranchLabel };
    }
    if (form.org_id === '' || form.org_id == null) {
      return { org: 'All organizations', branch: 'Unscoped' };
    }
    const org = organizations.find((item) => String(item.organization_number) === String(form.org_id));
    const orgLabel = org
      ? `${org.organization_name} (#${org.organization_number})`
      : `Organization #${form.org_id}`;
    if (form.branch_id === '' || form.branch_id == null) {
      return { org: orgLabel, branch: 'Whole organization' };
    }
    const branch = orgBranches.find((item) => String(item.branch_number) === String(form.branch_id));
    const branchLabel = branch
      ? `${branch.branch_name} (#${branch.branch_number})`
      : `Branch #${form.branch_id}`;
    return { org: orgLabel, branch: branchLabel };
  }, [isSuperAdmin, lockedOrgLabel, lockedBranchLabel, form.org_id, form.branch_id, organizations, orgBranches]);

  const openCreate = () => {
    setEditing('new');
    setForm({
      ...EMPTY_FORM,
      org_id: isSuperAdmin ? '' : (user?.org_num ?? ''),
      branch_id: isSuperAdmin ? '' : (user?.branch_num ?? ''),
    });
  };

  const openEdit = (row) => {
    const tj = row.template_json || {};
    setEditing(row);
    setForm({
      template_name: row.template_name || row.name || '',
      title: tj.title || row.title || row.template_name || '',
      subtitle: tj.subtitle || '',
      org_id: row.org_id ?? '',
      branch_id: row.branch_id ?? '',
      logo: tj.logo || null,
      logo_position: tj.logo_position || 'left',
      logo_size: Number(tj.logo_size) || 28,
      fonts: {
        title: { ...EMPTY_FORM.fonts.title, ...(tj.fonts?.title || {}) },
        heading: { ...EMPTY_FORM.fonts.heading, ...(tj.fonts?.heading || {}) },
        body: { ...EMPTY_FORM.fonts.body, ...(tj.fonts?.body || {}) },
        label: { ...EMPTY_FORM.fonts.label, ...(tj.fonts?.label || {}) },
      },
      colors: { ...EMPTY_FORM.colors, ...(tj.colors || {}) },
      sections: { ...EMPTY_FORM.sections, ...(tj.sections || row.sections || {}) },
      layout: (tj.layout || EMPTY_FORM.layout).map((item, index) => ({
        ...item,
        label: item.label || item.heading || item.field || item.type || `Block ${index + 1}`,
        order: item.order ?? index + 1,
        enabled: item.enabled !== false,
      })),
    });
  };

  const moveBlock = (index, direction) => {
    setForm((current) => {
      const layout = [...current.layout];
      const target = index + direction;
      if (target < 0 || target >= layout.length) return current;
      [layout[index], layout[target]] = [layout[target], layout[index]];
      return {
        ...current,
        layout: layout.map((item, order) => ({ ...item, order: order + 1 })),
      };
    });
  };

  const reorderLayout = (fromIndex, toIndex) => {
    setForm((current) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return current;
      const layout = [...current.layout];
      if (fromIndex >= layout.length || toIndex >= layout.length) return current;
      const [item] = layout.splice(fromIndex, 1);
      layout.splice(toIndex, 0, item);
      return {
        ...current,
        layout: layout.map((block, order) => ({ ...block, order: order + 1 })),
      };
    });
  };

  /** Canvas shows only enabled blocks — map enabled indexes back onto full layout. */
  const reorderEnabledBlocks = (fromEnabled, toEnabled) => {
    setForm((current) => {
      const enabledIndexes = current.layout
        .map((block, index) => (block.enabled !== false ? index : null))
        .filter((index) => index != null);
      const fromIndex = enabledIndexes[fromEnabled];
      const toIndex = enabledIndexes[toEnabled];
      if (fromIndex == null || toIndex == null || fromIndex === toIndex) return current;
      const layout = [...current.layout];
      const [item] = layout.splice(fromIndex, 1);
      layout.splice(toIndex, 0, item);
      return {
        ...current,
        layout: layout.map((block, order) => ({ ...block, order: order + 1 })),
      };
    });
  };

  const onLogoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'].includes(file.type)) {
      toast.error('Logo must be PNG, JPG, or SVG');
      return;
    }
    if (file.size > 900_000) {
      toast.error('Logo file is too large (max ~900KB)');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setForm((current) => ({ ...current, logo: dataUrl }));
    } catch {
      toast.error('Could not read logo file');
    }
  };

  const save = async () => {
    if (!form.template_name.trim()) {
      toast.error('Template name is required');
      return;
    }
    setSaving(true);
    try {
      const scopedOrgId = isSuperAdmin
        ? (form.org_id === '' ? null : Number(form.org_id))
        : (user?.org_num != null ? Number(user.org_num) : null);
      const scopedBranchId = isSuperAdmin
        ? (form.branch_id === '' ? null : Number(form.branch_id))
        : (user?.branch_num != null ? Number(user.branch_num) : null);
      const body = {
        template_name: form.template_name.trim(),
        name: form.template_name.trim(),
        title: form.title.trim() || form.template_name.trim(),
        subtitle: form.subtitle,
        logo: form.logo,
        logo_position: form.logo_position,
        logo_size: Number(form.logo_size) || 28,
        fonts: form.fonts,
        colors: form.colors,
        sections: form.sections,
        layout: form.layout.map(({ label, ...rest }) => rest),
        org_id: scopedOrgId,
        branch_id: scopedBranchId,
        active: true,
      };
      if (editing === 'new') {
        await platformService.createReportTemplate(body);
        toast.success('Template created');
      } else {
        await platformService.updateReportTemplate(editing.id, body);
        toast.success('Template saved');
      }
      setEditing(null);
      await load();
      onSaved?.();
    } catch (error) {
      toast.error(error.message || 'Could not save template');
    } finally {
      setSaving(false);
    }
  };

  const removeTemplate = async (row) => {
    if (row.is_default) {
      toast.error('The default template cannot be deleted');
      return;
    }
    if (!window.confirm(`Delete template “${row.template_name || row.name}”? This cannot be undone.`)) return;
    try {
      await platformService.deleteReportTemplate(row.id);
      toast.success('Template deleted');
      await load();
    } catch (error) {
      toast.error(error.message || 'Could not delete template');
    }
  };

  return (
    <section className="report-templates-admin" aria-label="Report templates">
      <header className="report-templates-admin__header">
        <div>
          <h2><FileText size={18} /> Report templates</h2>
          <p>Customize PDF title, logo, fonts, heading colors, and section order for your organization.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}><Plus size={16} /> New template</button>
      </header>

      {loading ? <p>Loading templates…</p> : (
        <div className="report-templates-admin__list">
          {!templates.length && <p className="report-templates-admin__empty">No templates yet. Create one to brand surgical pathology PDFs.</p>}
          {templates.map((row) => (
            <article key={row.id} className={`report-templates-admin__card${!row.active ? ' is-inactive' : ''}${row.is_default ? ' is-default' : ''}`}>
              <div>
                <strong>
                  {row.template_name || row.name}
                  {row.is_default ? <span className="report-templates-admin__badge">Default</span> : null}
                </strong>
                <small>
                  Org {row.org_id ?? 'all'} · Branch {row.branch_id ?? 'all'}
                  {row.is_default ? ' · Protected' : ''}
                </small>
              </div>
              <div className="report-templates-admin__actions">
                <button type="button" className="btn-control-secondary" onClick={() => openEdit(row)}><Pencil size={14} /> Edit</button>
                {!row.is_default && (
                  <button type="button" className="btn-control-secondary btn-delete-template" onClick={() => removeTemplate(row)}>
                    <Trash2 size={14} /> Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        title={editing === 'new' ? 'Create report template' : 'Edit report template'}
        className="report-templates-admin__modal report-templates-admin__modal--designer"
      >
        <div className="report-templates-admin__designer">
          <div className="report-templates-admin__form">
            <label>
              <span>Template name</span>
              <input value={form.template_name} onChange={(e) => setForm((c) => ({ ...c, template_name: e.target.value }))} />
            </label>
            <label>
              <span>PDF title</span>
              <input value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} />
            </label>
            <label>
              <span>Subtitle</span>
              <input value={form.subtitle} onChange={(e) => setForm((c) => ({ ...c, subtitle: e.target.value }))} />
            </label>

            <fieldset className="report-templates-admin__scope">
              <legend>Template audience</legend>
              <p className="report-templates-admin__hint">
                {isSuperAdmin
                  ? 'Choose which organization and branch this template is for.'
                  : 'This template is locked to your organization and branch.'}
              </p>
              {isSuperAdmin ? (
                <div className="report-templates-admin__scope-grid">
                  <label>
                    <span>Organization</span>
                    <select
                      value={form.org_id}
                      onChange={(e) => setForm((c) => ({ ...c, org_id: e.target.value, branch_id: '' }))}
                      aria-label="Organization for this template"
                    >
                      <option value="">All / unscoped</option>
                      {organizations.map((org) => (
                        <option key={org.id || org.organization_number} value={org.organization_number}>
                          {org.organization_name} (#{org.organization_number})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Branch</span>
                    <select
                      value={form.branch_id}
                      onChange={(e) => setForm((c) => ({ ...c, branch_id: e.target.value }))}
                      disabled={form.org_id === '' || form.org_id == null}
                      aria-label="Branch for this template"
                    >
                      <option value="">Whole organization</option>
                      {orgBranches.map((branch) => (
                        <option key={branch.id || branch.branch_number} value={branch.branch_number}>
                          {branch.branch_name} (#{branch.branch_number})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : (
                <div className="report-templates-admin__scope-locked" aria-label="Your organization and branch">
                  <div className="report-templates-admin__scope-chip">
                    <Building2 size={15} aria-hidden="true" />
                    <div>
                      <span>Organization</span>
                      <strong>{lockedOrgLabel}</strong>
                    </div>
                    <Lock size={13} aria-hidden="true" />
                  </div>
                  <div className="report-templates-admin__scope-chip">
                    <GitBranch size={15} aria-hidden="true" />
                    <div>
                      <span>Branch</span>
                      <strong>{lockedBranchLabel}</strong>
                    </div>
                    <Lock size={13} aria-hidden="true" />
                  </div>
                  {isSystemAdmin && (
                    <p className="report-templates-admin__hint">
                      Only Super Administrator can assign templates to another organization or branch.
                    </p>
                  )}
                </div>
              )}
            </fieldset>

            <fieldset>
              <legend>Logo (PNG / JPG / SVG)</legend>
              <input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={onLogoChange} />
              <select value={form.logo_position} onChange={(e) => setForm((c) => ({ ...c, logo_position: e.target.value }))}>
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
              <label>
                <span>Logo size ({form.logo_size} mm)</span>
                <input
                  type="range"
                  min="12"
                  max="64"
                  step="1"
                  value={form.logo_size}
                  onChange={(e) => setForm((c) => ({ ...c, logo_size: Number(e.target.value) }))}
                />
              </label>
              {form.logo && (
                <img
                  src={form.logo}
                  alt="Template logo preview"
                  className="report-templates-admin__logo-preview"
                  style={{ width: `${Math.round(form.logo_size * 2.4)}px`, height: 'auto', maxHeight: '80px' }}
                />
              )}
              {form.logo && <button type="button" className="btn-control-secondary" onClick={() => setForm((c) => ({ ...c, logo: null }))}>Remove logo</button>}
            </fieldset>

            <fieldset>
              <legend>Fonts & heading color</legend>
              {['title', 'heading', 'body', 'label'].map((key) => (
                <div className="report-templates-admin__font-row" key={key}>
                  <strong>{key}</strong>
                  <select
                    value={form.fonts[key].family}
                    onChange={(e) => setForm((c) => ({ ...c, fonts: { ...c.fonts, [key]: { ...c.fonts[key], family: e.target.value } } }))}
                  >
                    <option value="helvetica">Helvetica</option>
                    <option value="times">Times</option>
                    <option value="courier">Courier</option>
                  </select>
                  <label className="report-templates-admin__size">
                    <input
                      type="range"
                      min="7"
                      max="28"
                      step="0.5"
                      value={form.fonts[key].size}
                      onChange={(e) => setForm((c) => ({
                        ...c,
                        fonts: { ...c.fonts, [key]: { ...c.fonts[key], size: Number(e.target.value) } },
                      }))}
                    />
                    <input
                      type="number"
                      min="7"
                      max="28"
                      step="0.5"
                      value={form.fonts[key].size}
                      aria-label={`${key} size`}
                      onChange={(e) => setForm((c) => ({
                        ...c,
                        fonts: { ...c.fonts, [key]: { ...c.fonts[key], size: Number(e.target.value) || c.fonts[key].size } },
                      }))}
                    />
                    <span>pt</span>
                  </label>
                  <select
                    value={form.fonts[key].weight}
                    onChange={(e) => setForm((c) => ({ ...c, fonts: { ...c.fonts, [key]: { ...c.fonts[key], weight: e.target.value } } }))}
                  >
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                    <option value="italic">Italic</option>
                  </select>
                  <input
                    type="color"
                    value={form.fonts[key].color}
                    onChange={(e) => setForm((c) => ({ ...c, fonts: { ...c.fonts, [key]: { ...c.fonts[key], color: e.target.value } } }))}
                  />
                </div>
              ))}
              <label className="report-templates-admin__color">
                <span>Section heading color</span>
                <input
                  type="color"
                  value={form.colors.heading}
                  onChange={(e) => setForm((c) => ({
                    ...c,
                    colors: { ...c.colors, heading: e.target.value },
                    fonts: { ...c.fonts, heading: { ...c.fonts.heading, color: e.target.value }, title: { ...c.fonts.title, color: e.target.value } },
                  }))}
                />
              </label>
              <label className="report-templates-admin__color">
                <span>Heading fill</span>
                <input
                  type="color"
                  value={form.colors.heading_fill}
                  onChange={(e) => setForm((c) => ({ ...c, colors: { ...c.colors, heading_fill: e.target.value } }))}
                />
              </label>
              <label className="report-templates-admin__color">
                <span>Accent</span>
                <input
                  type="color"
                  value={form.colors.accent}
                  onChange={(e) => setForm((c) => ({ ...c, colors: { ...c.colors, accent: e.target.value } }))}
                />
              </label>
            </fieldset>

            <fieldset>
              <legend>Section headings</legend>
              {Object.entries(form.sections).map(([key, value]) => (
                <label key={key}>
                  <span>{key}</span>
                  <input
                    value={value}
                    onChange={(e) => setForm((c) => ({ ...c, sections: { ...c.sections, [key]: e.target.value } }))}
                  />
                </label>
              ))}
            </fieldset>

            <fieldset>
              <legend>PDF layout order</legend>
              <p className="report-templates-admin__hint">Drag rows or use arrows. Changes update the live design instantly.</p>
              <ul className="report-templates-admin__layout">
                {form.layout.map((block, index) => (
                  <li
                    key={`${block.id || block.type}-${index}`}
                    className={selectedBlockId === (block.id || `${block.type}-${index}`) ? 'is-active' : ''}
                    draggable
                    onDragStart={() => setListDragIndex(index)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (listDragIndex == null) return;
                      reorderLayout(listDragIndex, index);
                      setListDragIndex(null);
                    }}
                    onDragEnd={() => setListDragIndex(null)}
                    onClick={() => setSelectedBlockId(block.id || `${block.type}-${index}`)}
                  >
                    <span className="report-templates-admin__drag" aria-hidden="true"><GripVertical size={14} /></span>
                    <label>
                      <input
                        type="checkbox"
                        checked={block.enabled !== false}
                        onChange={(e) => setForm((c) => ({
                          ...c,
                          layout: c.layout.map((item, i) => (i === index ? { ...item, enabled: e.target.checked } : item)),
                        }))}
                      />
                      <span>{block.label || block.type}</span>
                    </label>
                    <div>
                      <button type="button" className="btn-control-secondary" aria-label="Move up" onClick={() => moveBlock(index, -1)}><ArrowUp size={14} /></button>
                      <button type="button" className="btn-control-secondary" aria-label="Move down" onClick={() => moveBlock(index, 1)}><ArrowDown size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </fieldset>

            <div className="report-templates-admin__form-actions">
              <button type="button" className="btn-control-secondary" disabled={saving} onClick={() => setEditing(null)}>Cancel</button>
              <button type="button" className="btn-primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save template'}</button>
            </div>
          </div>

          <ReportTemplateCanvas
            template={form}
            report={previewReport}
            scopeLabel={selectedScopeLabel}
            selectedBlockId={selectedBlockId}
            onSelectBlock={setSelectedBlockId}
            onReorder={reorderEnabledBlocks}
          />
        </div>
      </Modal>
    </section>
  );
}
