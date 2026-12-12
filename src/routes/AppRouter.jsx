import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary/ErrorBoundary';
import ClinicalShell from '../components/layout/ClinicalShell';
import { API_BASE_URL } from '../config';
import { APP_URLS } from './appUrls';
import AuthMiddleware, { LoadingScreen } from './authMiddleware';

const Workspace = lazy(() => import('../modules/workspace/PathologyWorkspace'));
const Dashboard = lazy(() => import('../modules/dashboard/Dashboard'));
const SlideLibrary = lazy(() => import('../modules/slides/SlideLibrary'));
const CaseLibrary = lazy(() => import('../modules/cases/CaseLibrary'));
const CaseRecordPage = lazy(() => import('../modules/cases/CaseRecordPage'));
const AdminPanel = lazy(() => import('../components/AdminPanel/AdminPanel'));
const AdministrationLogs = lazy(() => import('../components/AdministrationLogs/AdministrationLogs'));
const PlatformOperations = lazy(() => import('../modules/platform/PlatformOperations'));
const PatientDirectory = lazy(() => import('../modules/patients/PatientDirectory'));
const PatientProfile = lazy(() => import('../modules/patients/PatientProfile'));
const AIFeatures = lazy(() => import('../modules/ai/AIFeatures'));
const AILicensing = lazy(() => import('../modules/ai/AILicensing'));
const ManageAIFeatures = lazy(() => import('../modules/ai/ManageAIFeatures'));
const SystemSettings = lazy(() => import('../modules/admin/SystemSettings'));

function AdminContent({ children, flush = false }) {
  return (
    <ClinicalShell>
      <main id="main-content" className={flush ? 'admin-page-content admin-page-content--flush' : 'admin-page-content'}>
        <div className={flush ? 'admin-page-inner admin-page-inner--flush' : 'admin-page-inner'}>{children}</div>
      </main>
    </ClinicalShell>
  );
}

function AdminPage() { return <AdminContent><AdminPanel API={API_BASE_URL} /></AdminContent>; }
function AdminLogsPage() { return <AdminContent flush><AdministrationLogs /></AdminContent>; }
function AILicensingPage() { return <AdminContent flush><AILicensing /></AdminContent>; }
function ManageAIFeaturesPage() { return <AdminContent><ManageAIFeatures /></AdminContent>; }
function SystemSettingsPage() { return <AdminContent><SystemSettings /></AdminContent>; }
function LibraryShell({ title, children }) { return <ClinicalShell pageTitle={title}>{children}</ClinicalShell>; }
function HelpCenterPage() {
  return (
    <ClinicalShell pageTitle="Help Center">
      <main id="main-content" className="not-found">
        <h1>Help Center</h1>
        <p>Help resources for the VISTA pathology workspace are being prepared.</p>
        <Link to={APP_URLS.home} className="btn-primary route-link">Return to dashboard</Link>
      </main>
    </ClinicalShell>
  );
}
function NotFound() {
  return (
    <ClinicalShell pageTitle="Page not found">
      <main id="main-content" className="not-found">
        <h1>Page not found</h1>
        <p>The requested page does not exist.</p>
        <Link to={APP_URLS.home} className="btn-primary route-link">Return to workspace</Link>
      </main>
    </ClinicalShell>
  );
}

function Guard({ path, children }) {
  return <AuthMiddleware path={path} denyMode="message">{children}</AuthMiddleware>;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path={APP_URLS.home} element={<Guard path={APP_URLS.home}><ClinicalShell><ErrorBoundary title="The dashboard could not be displayed"><Dashboard /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.dashboard} element={<Navigate to={APP_URLS.home} replace />} />
          <Route path={APP_URLS.slides} element={<Guard path={APP_URLS.slides}><LibraryShell title="Slide Library"><ErrorBoundary title="The slide library could not be displayed"><SlideLibrary /></ErrorBoundary></LibraryShell></Guard>} />
          <Route path={APP_URLS.caseLibrary} element={<Guard path={APP_URLS.caseLibrary}><LibraryShell title="Case Library"><ErrorBoundary title="The case library could not be displayed"><CaseLibrary /></ErrorBoundary></LibraryShell></Guard>} />
          <Route path={APP_URLS.caseRecord} element={<Guard path={APP_URLS.caseRecord}><ClinicalShell pageTitle="Case Library" backTo={APP_URLS.caseLibrary}><ErrorBoundary title="The case record could not be displayed"><CaseRecordPage /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.cases} element={<Guard path={APP_URLS.cases}><ClinicalShell><ErrorBoundary title="The workspace could not be displayed"><Workspace /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.createCase} element={<Guard path={APP_URLS.createCase}><ClinicalShell><ErrorBoundary title="The create-case page could not be displayed"><Workspace /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.admin} element={<Guard path={APP_URLS.admin}><ErrorBoundary title="The admin panel could not be displayed"><AdminPage /></ErrorBoundary></Guard>} />
          <Route path={APP_URLS.adminSettings} element={<Guard path={APP_URLS.adminSettings}><ErrorBoundary title="System settings could not be displayed"><SystemSettingsPage /></ErrorBoundary></Guard>} />
          <Route path={APP_URLS.adminLogs} element={<Guard path={APP_URLS.adminLogs}><ErrorBoundary title="Activity logs could not be displayed"><AdminLogsPage /></ErrorBoundary></Guard>} />
          <Route path={APP_URLS.adminAiLicensing} element={<Guard path={APP_URLS.adminAiLicensing}><ErrorBoundary title="AI licensing could not be displayed"><AILicensingPage /></ErrorBoundary></Guard>} />
          <Route path={APP_URLS.adminAiFeatures} element={<Guard path={APP_URLS.adminAiFeatures}><ErrorBoundary title="AI feature management could not be displayed"><ManageAIFeaturesPage /></ErrorBoundary></Guard>} />
          <Route path={APP_URLS.platform} element={<Guard path={APP_URLS.platform}><ClinicalShell><ErrorBoundary title="Platform operations could not be displayed"><PlatformOperations /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.patients} element={<Guard path={APP_URLS.patients}><ClinicalShell><ErrorBoundary title="The patient directory could not be displayed"><PatientDirectory /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.patientProfile} element={<Guard path={APP_URLS.patientProfile}><ClinicalShell><ErrorBoundary title="The patient profile could not be displayed"><PatientProfile /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.aiFeatures} element={<Guard path={APP_URLS.aiFeatures}><ClinicalShell><ErrorBoundary title="AI features could not be displayed"><AIFeatures /></ErrorBoundary></ClinicalShell></Guard>} />
          <Route path={APP_URLS.help} element={<Guard path={APP_URLS.help}><HelpCenterPage /></Guard>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
