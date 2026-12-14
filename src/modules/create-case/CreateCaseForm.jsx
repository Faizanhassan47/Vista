import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { CloudUpload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import PatientPicker from '../../components/PatientPicker/PatientPicker';
import { caseService } from '../../services/caseService';
import { useAuth } from '../auth/AuthProvider';
import './CreateCaseForm.css';

function formatFileSize(bytes) {
  return `${Math.max(1, Math.round(bytes / (1024 * 1024)))} MB`;
}

function formatDeviceDateTime(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
}

export default function CreateCaseForm({
  onSubmit,
  selectedPatient,
  onPatientChange,
  requestedPatientId,
  busy,
  reviewersLoading,
  reviewersError,
  availableReviewers,
}) {
  const { user } = useAuth();
  const fileInput = useRef(null);
  const [files, setFiles] = useState([]);
  const [generatedCaseId, setGeneratedCaseId] = useState('');
  const [dragging, setDragging] = useState(false);
  const [deviceNow, setDeviceNow] = useState(() => formatDeviceDateTime());
  const createdBy = user?.display_name || user?.username || 'Not signed in';

  useEffect(() => {
    if (!selectedPatient?.id) {
      setGeneratedCaseId('');
      return undefined;
    }
    const controller = new AbortController();
    caseService.nextId(selectedPatient.id, controller.signal)
      .then((data) => setGeneratedCaseId(data.case_id))
      .catch((error) => {
        if (error.name !== 'AbortError') setGeneratedCaseId('');
      });
    return () => controller.abort();
  }, [selectedPatient?.id]);

  useEffect(() => {
    const timer = window.setInterval(() => setDeviceNow(formatDeviceDateTime()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const addFiles = (incoming) => {
    const nextFiles = Array.from(incoming || []);
    setFiles((current) => {
      const known = new Set(current.map((file) => `${file.name}:${file.size}:${file.lastModified}`));
      return [...current, ...nextFiles.filter((file) => !known.has(`${file.name}:${file.size}:${file.lastModified}`))];
    });
  };

  const removeFile = (fileToRemove) => setFiles((current) => current.filter((file) => file !== fileToRemove));
  const canSubmit = Boolean(selectedPatient && generatedCaseId && files.length && !busy);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (busy) return;
    if (!selectedPatient) {
      toast.error('Select a patient before creating a case.');
      return;
    }
    if (!generatedCaseId) {
      toast.error('Case ID is not ready yet. Select a patient and try again.');
      return;
    }
    if (!files.length) {
      toast.error('Upload at least one image or slide file before creating a case.');
      return;
    }
    onSubmit(event, files);
  };

  return (
    <section className="create-case-page">
      <h1>Create New Case</h1>
      <form className="create-case-page__grid" onSubmit={handleSubmit} noValidate>
        <div className="create-case-page__main">
          <div className="create-case-page__details">
            <div className="create-case-page__case-id">
              <label htmlFor="create-case-id">Case ID</label>
              <div>
                <input
                  id="create-case-id"
                  name="case_id"
                  value={generatedCaseId || (selectedPatient ? 'Generating…' : 'Select a patient first')}
                  readOnly
                  required={Boolean(generatedCaseId)}
                  aria-label="Next case ID, assigned when submitted"
                />
                {selectedPatient?.id != null && <input type="hidden" name="patient_id" value={selectedPatient.id} />}
              </div>
            </div>
            <div className="create-case-page__row create-case-page__patient">
              <span>Patient ID *</span>
              <div>
                <PatientPicker value={selectedPatient} onChange={onPatientChange} initialPatientId={requestedPatientId} disabled={busy} selectedDisplay="identifier" />
              </div>
            </div>
            <div className="create-case-page__row">
              <span>Patient Name</span>
              <output>{selectedPatient?.display_label || (selectedPatient ? `${selectedPatient.first_name || ''} ${selectedPatient.last_name || ''}`.trim() : '')}</output>
            </div>
            <label className="create-case-page__row">
              <span>Case Description</span>
              <input name="description" placeholder="Enter case description" />
            </label>
            <label className="create-case-page__row">
              <span>Assigned Pathologist</span>
              <select name="reviewer" disabled={busy || reviewersLoading || Boolean(reviewersError)}>
                <option value="">Unassigned</option>
                {availableReviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.username}>{reviewer.display_name || reviewer.username}</option>
                ))}
              </select>
            </label>
            <label className="create-case-page__row"><span>Image / Slide Name</span><input name="slide_label" defaultValue="Slide 1" maxLength={120} aria-label="Image / Slide Name" /></label>
            <div className="create-case-page__row">
              <span>Created by</span>
              <output>{createdBy}</output>
            </div>
            <div className="create-case-page__row">
              <span>Created at</span>
              <time dateTime={new Date().toISOString()}>{deviceNow}</time>
            </div>
          </div>
          <div className="create-case-page__actions">
            <Link className="create-case-page__cancel" to="/case-library">Cancel</Link>
            <button className="btn-primary" type="submit" disabled={!canSubmit} title={!files.length ? 'Upload an image first' : undefined}>
              {busy ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        </div>

        <div className="create-case-page__side">
          <section className="create-case-page__uploads" aria-labelledby="create-case-upload-title">
            <header>
              <strong id="create-case-upload-title">Upload files *</strong>
              <span>At least one image or slide is required</span>
            </header>
            <label
              className={`create-case-page__dropzone${!files.length ? ' create-case-page__dropzone--required' : ''}`}
              onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(event.dataTransfer.files);
              }}
              data-dragging={dragging || undefined}
              aria-label="Choose files or drop them to upload"
            >
              <input
                ref={fileInput}
                name="image"
                type="file"
                multiple
                required
                accept=".svs,.tif,.tiff,.ndpi,.mrxs,.scn,.dcm,.nii,.nii.gz,.nrrd,.nhdr,image/jpeg,image/png"
                onChange={(event) => { addFiles(event.target.files); event.target.value = ''; }}
                disabled={busy}
              />
              <CloudUpload size={30} strokeWidth={1.5} aria-hidden="true" />
              <span>Choose a file or drag &amp; drop it here</span>
              <small>WSI, DCM, NII, JPG and PNG formats — required to create a case</small>
              <span className="create-case-page__browse" aria-hidden="true">Browse File</span>
            </label>
            {!files.length && <p className="create-case-page__upload-hint" role="status">Upload at least one file before submitting.</p>}
          </section>

          <section className="create-case-page__attachments" aria-labelledby="create-case-attachments-title">
            <header>
              <strong id="create-case-attachments-title">Attachments</strong>
              <span>Files associated with the case</span>
            </header>
            {files.length ? files.map((file) => (
              <div className="create-case-page__attachment" key={`${file.name}:${file.size}:${file.lastModified}`}>
                <span>{file.name}</span>
                <small>{formatFileSize(file.size)}</small>
                <button type="button" onClick={() => removeFile(file)} disabled={busy} aria-label={`Remove ${file.name}`}><X size={14} /></button>
              </div>
            )) : <p>No files selected.</p>}
          </section>
        </div>
      </form>
    </section>
  );
}
