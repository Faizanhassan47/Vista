from pathlib import Path

p = Path(__file__).with_name("PatientProfile.jsx")
lines = p.read_text(encoding="utf-8").splitlines(True)
head = "".join(lines[:93])
tail = r'''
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
    if (activeTab === 'cases') return <Cases patientId={patientId} canEdit={canWrite} />;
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
            {currentPatient.medical_record_number && <span>MRN {currentPatient.medical_record_number}</span>}
            <span>{currentPatient.status}</span>
          </div>
        </div>
        <div className="patient-profile__actions">
          {canWrite && <button className="btn-control-secondary" onClick={() => setEditOpen(true)}><Pencil size={15} />Edit patient</button>}
          <Link to={`/create-case?patient=${patientId}`} className="btn-control-secondary route-link"><Plus size={15} />Create case</Link>
          {canExport && <a className="btn-primary" href={patientService.exportUrl(patientId)}><Download size={15} />Export JSON</a>}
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
              <Field label="Medical record number"><input name="medical_record_number" defaultValue={currentPatient.medical_record_number || ''} /></Field>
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
'''
p.write_text(head + tail, encoding="utf-8")
print("ok", len((head + tail).splitlines()))
