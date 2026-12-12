import { Activity, BrainCircuit, ClipboardList, FolderOpen, Images, LayoutDashboard, Microscope, Settings, ShieldCheck, UsersRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { APP_URLS } from '../../routes/appUrls';
import { useRoleAccess } from '../../routes/authMiddleware';
import './ClinicalSidebar.css';

const isActive = (pathname, path) => (
  pathname === path || (path !== '/' && pathname.startsWith(`${path}/`))
    ? ' clinical-nav__link--active'
    : ''
);

export default function ClinicalSidebar({ branding }) {
  const { pathname } = useLocation();
  const { can } = useRoleAccess();

  return (
    <aside className="clinical-sidebar" aria-label="Primary navigation">
      <Link to={APP_URLS.home} className="clinical-brand">
        {branding?.logo ? <img src={branding.logo} alt="" /> : <Microscope size={23} />}
        <span>
          <strong>{branding?.title || 'Digital Pathology Platform'}</strong>
          <small>{branding?.subtitle || 'Digital Pathology Platform'}</small>
        </span>
      </Link>
      <nav className="clinical-nav">
        <span className="clinical-nav__label">WORKSPACE</span>
        {can('dashboard') && (
          <Link to={APP_URLS.home} className={`clinical-nav__link${isActive(pathname, APP_URLS.home)}`}>
            <LayoutDashboard size={16} />Dashboard
          </Link>
        )}
        {can('casesWorkspace') && (
          <Link to={APP_URLS.cases} className={`clinical-nav__link${isActive(pathname, APP_URLS.cases)}`}>
            <ClipboardList size={16} />Cases workspace
          </Link>
        )}
        {can('caseLibrary') && (
          <Link to={APP_URLS.caseLibrary} className={`clinical-nav__link${isActive(pathname, APP_URLS.caseLibrary)}`}>
            <FolderOpen size={16} />Case library
          </Link>
        )}
        {can('slides') && (
          <Link to={APP_URLS.slides} className={`clinical-nav__link${isActive(pathname, APP_URLS.slides)}`}>
            <Images size={16} />Slide library
          </Link>
        )}
        {can('patients') && (
          <Link to={APP_URLS.patients} className={`clinical-nav__link${isActive(pathname, APP_URLS.patients)}`}>
            <UsersRound size={16} />Patient directory
          </Link>
        )}
        {can('aiFeatures') && (
          <Link to={APP_URLS.aiFeatures} className={`clinical-nav__link${isActive(pathname, APP_URLS.aiFeatures)}`}>
            <BrainCircuit size={16} />AI Extensions
          </Link>
        )}
        {can('platform') && (
          <Link to={APP_URLS.platform} className={`clinical-nav__link${isActive(pathname, APP_URLS.platform)}`}>
            <Activity size={16} />Operations
          </Link>
        )}

        {(can('adminUsers') || can('adminSettings') || can('adminAiFeatures') || can('adminAiLicensing') || can('adminLogs')) && (
          <>
            <span className="clinical-nav__spacer" />
            <span className="clinical-nav__label">MANAGEMENT</span>
            {can('adminUsers') && (
              <Link to={APP_URLS.admin} className={`clinical-nav__link${pathname === APP_URLS.admin ? ' clinical-nav__link--active' : ''}`}>
                <ShieldCheck size={16} />Organization Management
              </Link>
            )}
            {can('adminSettings') && (
              <Link to={APP_URLS.adminSettings} className={`clinical-nav__link${isActive(pathname, APP_URLS.adminSettings)}`}>
                <Settings size={16} />System settings
              </Link>
            )}
            {can('adminAiFeatures') && (
              <Link to={APP_URLS.adminAiFeatures} className={`clinical-nav__link${isActive(pathname, APP_URLS.adminAiFeatures)}`}>
                <Settings size={16} />AI model management
              </Link>
            )}
            {can('adminAiLicensing') && (
              <Link to={APP_URLS.adminAiLicensing} className={`clinical-nav__link${isActive(pathname, APP_URLS.adminAiLicensing)}`}>
                <Settings size={16} />AI licensing
              </Link>
            )}
            {can('adminLogs') && (
              <Link to={APP_URLS.adminLogs} className={`clinical-nav__link${isActive(pathname, APP_URLS.adminLogs)}`}>
                <Activity size={16} />Activity logs
              </Link>
            )}
          </>
        )}
      </nav>
    </aside>
  );
}
