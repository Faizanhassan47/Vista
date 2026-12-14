/* oxlint-disable react/set-state-in-effect -- request effects intentionally publish async loading state */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Download, FlaskConical, FolderOpen, Pencil, Trash2, UserRound } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Field from '../../components/Field/Field';
import Modal from '../../components/Modal/Modal';
import { useAuth } from '../auth/AuthProvider';
import { patientService } from '../../services/patientService';
import ReferenceTable from '../../components/ReferenceTable/ReferenceTable';
import './PatientProfile.css';

const tabs = [
  ['overview', 'Overview', Activity],
  ['cases', 'Case history', FolderOpen],
  ['tests', 'Tests', FlaskConical],
];
const adminRoles = new Set(['System Administrator', 'Super Administrator']);
const writableRoles = new Set(['System Administrator', 'Super Administrator', 'Laboratory Manager']);
const exportRoles = new Set(['System Administrator', 'Super Administrator', 'Laboratory Manager', 'Pathologist']);

const formatDate = (value, dateOnly = false) => {
  if (!value) return 'Not recorded'; const parsed = new Date(value); if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, dateOnly ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' }).format(parsed);
};

function LoadingPanel() { return <div className="patient-profile__loading"><span className="loading-spinner" /> Loading patient records…</div>; }
function ErrorPanel({ error, retry }) { return <div className="patient-profile__error" role="alert"><strong>Unable to load this section</strong><span>{error}</span><button className="btn-control-secondary" onClick={retry}>Try again</button></div>; }

function Overview({ profile }) {
  const { patient, summary, medical_history: medical, recent_cases: cases = [] } = profile;
  const history = medical?.history || {};
  const totalCases = summary?.total_cases ?? cases.length;
  const completedCases = summary?.completed_cases
    ?? cases.filter((item) => String(item.status || '').toLowerCase() === 'reviewed').length;
  return (
    <div className="patient-overview">
      <section className="patient-profile__section">
        <header><h2>Patient details</h2></header>
        <dl className="patient-detail-grid">
          <div><dt>Patient name</dt><dd>{patient.display_label || [patient.first_name, patient.last_name].filter(Boolean).join(' ') || '—'}</dd></div>
          <div><dt>CNIC</dt><dd>{patient.cnic || '—'}</dd></div>
          <div><dt>Blood group</dt><dd>{patient.blood_group || 'Not recorded'}</dd></div>
          <div><dt>Date of birth</dt><dd>{formatDate(patient.date_of_birth, true)}</dd></div>
          <div><dt>Created by</dt><dd>{patient.created_by || '—'}</dd></div>
          <div><dt>Gender</dt><dd>{patient.sex || 'Not recorded'}</dd></div>
        </dl>
      </section>
      <div className="patient-overview__columns">
        <SummaryList
          title="Latest cases"
          items={cases}
          render={(item) => (
            <Link to={`/cases?case=${item.id}`}>
              <span>{item.case_id} · {item.status}</span>
              <small>{item.description || item.file_type || 'Case'} · {formatDate(item.created_at)}</small>
            </Link>
          )}
        />
        <StatCard title="Total patient cases" value={totalCases} detail="All cases linked to this patient" />
        <StatCard title="Completed cases" value={completedCases} detail="Cases marked Reviewed" />
      </div>
    </div>
  );
}
function SummaryList({ title, items, render }) {
  return (
    <section className="patient-profile__section">
      <header><h2>{title}</h2></header>
      {items.length ? <div className="patient-summary-list">{items.map((item) => <div key={item.id}>{render(item)}</div>)}</div> : <p className="patient-empty-copy">No records.</p>}
    </section>
  );
}
function StatCard({ title, value, detail }) {
  return (
    <div></div>
  );
}

function Cases({ patientId }) {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async (signal) => {
    try {
      setData(await patientService.cases(patientId, { search, status, date_from: dateFrom, date_to: dateTo }, signal));
      setError('');
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    }
  }, [patientId, search, status, dateFrom, dateTo]);
  useEffect(() => {
    const c = new AbortController();
    const t = setTimeout(() => load(c.signal), 200);
    return () => { clearTimeout(t); c.abort(); };
  }, [load]);
  if (error) return <ErrorPanel error={error} retry={() => load()} />;
  const formatSize = (value) => {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  return (
    <div className="patient-tab-stack">
      <section className="patient-profile__toolbar">
        <input aria-label="Search case history" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search case ID or description" />
        <select aria-label="Filter case status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option>New</option>
          <option>In Review</option>
          <option>Reviewed</option>
        </select>
        <input aria-label="Cases from date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <input aria-label="Cases through date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        <Link className="btn-primary route-link" to={`/create-case?patient=${patientId}`}>Create pathology case</Link>
      </section>
      {!data ? <LoadingPanel /> : (
        <DataTable
          headers={['Case ID', 'Description', 'File type', 'Format', 'Size', 'Reviewer', 'Status', 'Created by', 'Created at', 'Actions']}
          rows={(data.items || []).map((item) => [
            item.case_id,
            item.description || '—',
            item.file_type || '—',
            item.format || '—',
            formatSize(item.file_size),
            item.reviewer || '—',
            item.status || '—',
            item.created_by || '—',
            formatDate(item.created_at),
            <span className="patient-row-actions" key="actions">
              <Link to={`/cases?case=${item.id}`}>Open</Link>
              {item.first_slide_id && <Link to={`/cases?case=${item.id}&slide=${item.first_slide_id}`}>Slide</Link>}
            </span>,
          ])}
          empty="No linked cases."
        />
      )}
    </div>
  );
}

function Tests({ patientId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const load = useCallback(async (signal) => {
    try {
      setData(await patientService.tests(patientId, {}, signal));
      setError('');
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    }
  }, [patientId]);
  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);
  if (error) return <ErrorPanel error={error} retry={() => load()} />;
  const items = data?.items || [];
  const columns = [
    { key: 'patient', label: 'Patient ID', fit: true, render: (item) => item.patient_identifier || item.patient_id || '—' },
    { key: 'case', label: 'Case ID', fit: true, render: (item) => item.case_number || (item.case_id ? `#${item.case_id}` : '—') },
    { key: 'name', label: 'Name of test', fit: true, render: (item) => item.test_name || '—' },
    { key: 'ordered', label: 'Order date', fit: true, render: (item) => formatDate(item.order_date || item.created_at) },
    { key: 'created_by', label: 'Created by', fit: true, render: (item) => item.created_by || '—' },
    { key: 'updated', label: 'Updated at', fit: true, render: (item) => formatDate(item.updated_at || item.created_at) },
  ];
  return (
    <div className="patient-tab-stack">
      {!data ? <LoadingPanel /> : (
        <ReferenceTable
          columns={columns}
          rows={items}
          rowKey={(item) => item.id}
          onRowClick={setSelected}
          empty="No tests linked to this patient yet. Creating a case adds a test record automatically."
        />
      )}
      <Modal open={Boolean(selected)} title="Test details" onClose={() => setSelected(null)} footer={null}>
        {selected && (
          <div className="patient-export-preview">
            <dl className="patient-detail-grid">
              <div><dt>Patient ID</dt><dd>{selected.patient_identifier || selected.patient_id || '—'}</dd></div>
              <div><dt>Case ID</dt><dd>{selected.case_number || selected.case_id || '—'}</dd></div>
              <div><dt>Name of test</dt><dd>{selected.test_name || '—'}</dd></div>
              <div><dt>Test ID</dt><dd>{selected.test_identifier || selected.id || '—'}</dd></div>
              <div><dt>Category</dt><dd>{selected.test_category || '—'}</dd></div>
              <div><dt>Status</dt><dd>{selected.status || '—'}</dd></div>
              <div><dt>Order date</dt><dd>{formatDate(selected.order_date || selected.created_at)}</dd></div>
              <div><dt>Created by</dt><dd>{selected.created_by || '—'}</dd></div>
              <div><dt>Updated at</dt><dd>{formatDate(selected.updated_at || selected.created_at)}</dd></div>
              <div><dt>Summary result</dt><dd>{selected.summary_result || '—'}</dd></div>
            </dl>
            {selected.case_id ? (
              <div className="patient-form__actions">
                <Link className="btn-primary route-link" to={`/cases?case=${selected.case_id}`}>Open case</Link>
              </div>
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}

function DataTable({ headers, rows, empty, onRowClick }) {
  const records = rows.map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index]])));
  return (
    <ReferenceTable
      showOpen={Boolean(onRowClick)}
      rows={records}
      empty={empty}
      onRowClick={onRowClick}
      columns={headers.map((header) => ({ key: header, label: header, fit: true }))}
    />
  );
}

function ExportPreview({ data }) {
  if (!data) return null;
  const patient = data.patient || {};
  const cases = data.case_history || [];
  const tests = data.test_history || [];
  const reports = data.reports || [];
  const slides = data.slides || [];
  const formatSize = (value) => {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  return (
    <div className="patient-export-preview">
      <section>
        <h3>Patient</h3>
        <dl className="patient-detail-grid">
          <div><dt>ID</dt><dd>{patient.id ?? '—'}</dd></div>
          <div><dt>Display label</dt><dd>{patient.display_label || '—'}</dd></div>
          <div><dt>Patient identifier</dt><dd>{patient.patient_identifier || '—'}</dd></div>
          <div><dt>First name</dt><dd>{patient.first_name || '—'}</dd></div>
          <div><dt>Last name</dt><dd>{patient.last_name || '—'}</dd></div>
          <div><dt>CNIC</dt><dd>{patient.cnic || '—'}</dd></div>
          <div><dt>Date of birth</dt><dd>{formatDate(patient.date_of_birth, true)}</dd></div>
          <div><dt>Sex</dt><dd>{patient.sex || '—'}</dd></div>
          <div><dt>Blood group</dt><dd>{patient.blood_group || '—'}</dd></div>
          <div><dt>Phone</dt><dd>{patient.phone || '—'}</dd></div>
          <div><dt>Address</dt><dd>{patient.address || '—'}</dd></div>
          <div><dt>Created by</dt><dd>{patient.created_by || '—'}</dd></div>
          <div><dt>Created at</dt><dd>{formatDate(patient.created_at)}</dd></div>
          <div><dt>Updated by</dt><dd>{patient.updated_by || '—'}</dd></div>
          <div><dt>Updated at</dt><dd>{formatDate(patient.updated_at)}</dd></div>
        </dl>
      </section>
      <section>
        <h3>Cases ({cases.length})</h3>
        {cases.length ? (
          <ul className="patient-export-list">
            {cases.map((item) => (
              <li key={item.id || item.case_id}>
                <strong>{item.case_id}</strong>
                <span>{item.description || 'No description'}</span>
                <span>{item.filename || '—'}</span>
                <span>{item.file_type || '—'} / {item.format || '—'}</span>
                <span>{item.width && item.height ? `${item.width}×${item.height}` : '—'}</span>
                <span>{formatSize(item.file_size)}</span>
                <span>{item.status || '—'}</span>
                <span>{item.reviewer || '—'}</span>
                <span>{item.created_by || '—'}</span>
                <span>{formatDate(item.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="patient-empty-copy">No cases linked.</p>}
      </section>
      <section>
        <h3>Tests ({tests.length})</h3>
        {tests.length ? (
          <ul className="patient-export-list">
            {tests.map((item) => (
              <li key={item.id}>
                <strong>{item.test_name || item.test_identifier || 'Test'}</strong>
                <span>Case {item.case_number || item.case_id || '—'}</span>
                <span>{formatDate(item.order_date || item.created_at)}</span>
                <span>{item.created_by || '—'}</span>
              </li>
            ))}
          </ul>
        ) : <p className="patient-empty-copy">No tests linked.</p>}
      </section>
      <section>
        <h3>Reports ({reports.length})</h3>
        {reports.length ? (
          <ul className="patient-export-list">
            {reports.map((item) => (
              <li key={item.id}>
                <strong>Report #{item.id} v{item.version}</strong>
                <span>Case {item.case_number || item.case_id || '—'}</span>
                <span>{item.status || '—'}</span>
                <span>{formatDate(item.finalized_at || item.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="patient-empty-copy">No reports linked.</p>}
      </section>
      <section>
        <h3>Slides ({slides.length})</h3>
        {slides.length ? (
          <ul className="patient-export-list">
            {slides.map((item) => (
              <li key={item.id}>
                <strong>{item.label || `Slide #${item.id}`}</strong>
                <span>Case {item.case_number || item.case_id || '—'}</span>
                <span>{item.stain || 'Stain N/A'}</span>
                <span>QC {item.qc_status || 'N/A'}</span>
              </li>
            ))}
          </ul>
        ) : <p className="patient-empty-copy">No slides linked.</p>}
      </section>
    </div>
  );
}

export default function PatientProfile() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportData, setExportData] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportDownloading, setExportDownloading] = useState(false);
  const canAdmin = adminRoles.has(user?.role);
  const canWrite = writableRoles.has(user?.role);
  const canExport = exportRoles.has(user?.role);
  const load = useCallback(async (signal) => {
    setLoading(true);
    try {
      setProfile(await patientService.profile(patientId, signal));
      setError('');
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [patientId]);
  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);
  const currentPatient = profile?.patient;
  const summary = profile?.summary;
  async function update(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries([...form.entries()].map(([key, value]) => [key, value || null]));
    try {
      await patientService.update(patientId, payload);
      toast.success('Patient details updated');
      setEditOpen(false);
      await load();
    } catch (e) {
      toast.error(e.message);
    }
  }
  async function removePatient() {
    setDeleting(true);
    try {
      await patientService.delete(patientId);
      toast.success('Patient profile deleted');
      navigate('/patients');
    } catch (e) {
      toast.error(e.message);
      setDeleting(false);
    }
  }
  async function openExport() {
    setExportOpen(true);
    setExportLoading(true);
    setExportData(null);
    try {
      setExportData(await patientService.export(patientId));
    } catch (e) {
      toast.error(e.message);
      setExportOpen(false);
    } finally {
      setExportLoading(false);
    }
  }
  async function downloadExportPdf() {
    setExportDownloading(true);
    try {
      await patientService.exportPdf(patientId);
      toast.success('Export downloaded');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setExportDownloading(false);
    }
  }
  const content = useMemo(() => {
    if (!profile) return null;
    if (activeTab === 'cases') return <Cases patientId={patientId} />;
    if (activeTab === 'tests') return <Tests patientId={patientId} />;
    return <Overview profile={profile} />;
  }, [activeTab, profile, patientId, canWrite]);

  if (loading) return <main className="patient-profile"><LoadingPanel /></main>;
  if (error) return <main className="patient-profile"><ErrorPanel error={error} retry={() => load()} /></main>;

  return (
    <main id="main-content" className="patient-profile">
      <section className="patient-profile__identity">
        <div className="patient-profile__avatar"><UserRound /></div>
        <div className="patient-profile__identity-main">
          <p className="page-eyebrow">Patient profile</p>
          <h1>{currentPatient.display_label}</h1>
          <div>
            <span>{currentPatient.patient_identifier}</span>
            {currentPatient.cnic && <span>CNIC {currentPatient.cnic}</span>}
          </div>
        </div>
        <div className="patient-profile__actions">
          {canWrite && <button className="btn-control-secondary" onClick={() => setEditOpen(true)}><Pencil size={15} />Edit patient</button>}
          {canExport && <button type="button" className="btn-primary" onClick={openExport}><Download size={15} />Export</button>}
          {canAdmin && <button className="btn-patient-delete" onClick={() => setDeleteOpen(true)}><Trash2 size={15} />Delete patient</button>}
        </div>
      </section>
      <section className="patient-profile__metrics">
        <div><span>Total patient cases</span><strong>{summary.total_cases}</strong></div>
        <div><span>Completed cases</span><strong>{summary.completed_cases ?? 0}</strong></div>
        <div><span>Finalized reports</span><strong>{summary.total_finalized_reports}</strong></div>
        <div><span>Digital slides</span><strong>{summary.total_slides}</strong></div>
      </section>
      <nav className="patient-profile__tabs" aria-label="Patient record sections">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            className={activeTab === id ? 'patient-profile__tab patient-profile__tab--active' : 'patient-profile__tab'}
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={15} />{label}
          </button>
        ))}
      </nav>
      <section className="patient-profile__content">{content}</section>
      <Modal open={editOpen} title="Edit patient details" onClose={() => setEditOpen(false)} footer={null}>
        {currentPatient && (
          <form className="patient-form" onSubmit={update}>
            <div className="patient-form__grid">
              <Field label="First name"><input name="first_name" defaultValue={currentPatient.first_name || ''} required /></Field>
              <Field label="Last name"><input name="last_name" defaultValue={currentPatient.last_name || ''} required /></Field>
              <Field label="CNIC"><input name="cnic" defaultValue={currentPatient.cnic || ''} inputMode="numeric" pattern="\d{13}" minLength={13} maxLength={13} title="CNIC must be exactly 13 digits" placeholder="13 digits, no dashes" /></Field>
              <Field label="Date of birth"><input name="date_of_birth" type="date" defaultValue={currentPatient.date_of_birth || ''} /></Field>
              <Field label="Gender"><select name="sex" defaultValue={currentPatient.sex || ''}><option value="">Not recorded</option><option>Male</option><option>Female</option></select></Field>
              <Field label="Blood group"><input name="blood_group" defaultValue={currentPatient.blood_group || ''} /></Field>
              <Field label="Phone"><input name="phone" defaultValue={currentPatient.phone || ''} /></Field>
            </div>
            <Field label="Address"><textarea name="address" defaultValue={currentPatient.address || ''} rows={3} /></Field>
            <div className="patient-form__actions">
              <button type="button" className="btn-control-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn-primary">Save changes</button>
            </div>
          </form>
        )}
      </Modal>
      <Modal open={deleteOpen} title="Delete patient profile" onClose={() => setDeleteOpen(false)} footer={null}>
        <div className="patient-delete-dialog">
          <p>Are you sure you want to delete patient <strong>{currentPatient?.display_label}</strong> ({currentPatient?.patient_identifier})?</p>
          <p className="patient-delete-warning">This action cannot be undone. All cases, slides, and related records for this profile will be permanently removed.</p>
          <div className="patient-delete-actions">
            <button type="button" className="btn-control-secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn-patient-delete-confirm" onClick={removePatient} disabled={deleting}>{deleting ? 'Deleting…' : 'Permanently delete patient'}</button>
          </div>
        </div>
      </Modal>
      <Modal
        open={exportOpen}
        title="Patient export"
        onClose={() => setExportOpen(false)}
        footer={(
          <>
            <button type="button" className="modal-button modal-button--secondary" onClick={() => setExportOpen(false)}>Close</button>
            <button type="button" className="modal-button modal-button--primary" onClick={downloadExportPdf} disabled={exportLoading || exportDownloading || !exportData}>
              {exportDownloading ? 'Downloading…' : 'Download PDF'}
            </button>
          </>
        )}
      >
        {exportLoading ? <LoadingPanel /> : <ExportPreview data={exportData} />}
      </Modal>
    </main>
  );
}
