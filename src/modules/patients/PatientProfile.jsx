/* oxlint-disable react/set-state-in-effect -- request effects intentionally publish async loading state */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Download, FolderOpen, Pencil, Trash2, UserRound } from 'lucide-react';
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
        <header><h2>Demographic summary</h2></header>
        <dl className="patient-detail-grid">
          <div><dt>Date of birth</dt><dd>{formatDate(patient.date_of_birth, true)}{patient.age != null ? ` (${patient.age} years)` : ''}</dd></div>
          <div><dt>Gender</dt><dd>{patient.sex || 'Not recorded'}</dd></div>
          <div><dt>Blood group</dt><dd>{patient.blood_group || 'Not recorded'}</dd></div>
          <div><dt>Phone</dt><dd>{patient.phone || 'Not recorded'}</dd></div>
          <div><dt>Address</dt><dd>{patient.address || 'Not recorded'}</dd></div>
        </dl>
      </section>
      <div className="patient-overview__columns">
        <SummaryList
          title="Latest cases"
          items={cases}
          render={(item) => (
            <Link to={`/cases?case=${item.id}`}>
              <span>{item.case_id} · {item.status}</span>
              <small>{formatDate(item.created_at)}</small>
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

function Cases({ patientId }) { const [data, setData] = useState(null); const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [dateFrom, setDateFrom] = useState(''); const [dateTo, setDateTo] = useState(''); const [error, setError] = useState(''); const load = useCallback(async (signal) => { try { setData(await patientService.cases(patientId, { search, status, date_from: dateFrom, date_to: dateTo }, signal)); setError(''); } catch (e) { if (e.name !== 'AbortError') setError(e.message); } }, [patientId, search, status, dateFrom, dateTo]); useEffect(() => { const c = new AbortController(); const t = setTimeout(() => load(c.signal), 200); return () => { clearTimeout(t); c.abort(); }; }, [load]); if (error) return <ErrorPanel error={error} retry={() => load()} />; return <div className="patient-tab-stack"><section className="patient-profile__toolbar"><input aria-label="Search case history" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search case or accession" /><select aria-label="Filter case status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>New</option><option>In Review</option><option>Reviewed</option></select><input aria-label="Cases from date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /><input aria-label="Cases through date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /><Link className="btn-primary route-link" to={`/create-case?patient=${patientId}`}>Create pathology case</Link></section> {!data ? <LoadingPanel /> : <DataTable headers={['Case', 'Received', 'Slides', 'Report', 'Pathologist', 'Status', 'Actions']} rows={data.items.map((item) => {
  const caseCompleted = ['reviewed', 'completed'].includes(String(item.status || '').toLowerCase());
  const reportLabel = caseCompleted ? (item.report_status || 'No report') : '—';
  return [item.case_id, formatDate(item.created_at), item.slide_count, reportLabel, item.reviewer || 'Unassigned', item.status, <span className="patient-row-actions" key="actions"><Link to={`/cases?case=${item.id}`}>Case</Link>{item.first_slide_id && <Link to={`/cases?case=${item.id}&slide=${item.first_slide_id}`}>Slide</Link>}{caseCompleted && item.latest_report_id && <a href={`/api/reports/${item.latest_report_id}/pdf`}>Report</a>}</span>];
})} empty="No linked cases." />}</div>; }

function DataTable({ headers, rows, empty }) {
  const records = rows.map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index]])));
  return <ReferenceTable showOpen={false} rows={records} empty={empty} columns={headers.map((header) => ({ key: header, label: header, fit: true }))} />;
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
  const content = useMemo(() => {
    if (!profile) return null;
    if (activeTab === 'cases') return <Cases patientId={patientId} />;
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
            <span>{currentPatient.status}</span>
          </div>
        </div>
        <div className="patient-profile__actions">
          {canWrite && <button className="btn-control-secondary" onClick={() => setEditOpen(true)}><Pencil size={15} />Edit patient</button>}
          {canExport && <a className="btn-primary" href={patientService.exportPdfUrl(patientId)}><Download size={15} />Export PDF</a>}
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
              <Field label="Status"><select name="status" defaultValue={currentPatient.status}><option>Active</option><option>Inactive</option><option>Deceased</option><option>Archived</option></select></Field>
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
    </main>
  );
}
