import { Fragment, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { UserPlus, Users, KeyRound, Search, Eye, EyeOff, Building2, GitBranch, Pencil, ChevronDown } from 'lucide-react';
import './AdminPanel.css';
import { useAuth } from '../../modules/auth/AuthProvider';
import Modal from '../Modal/Modal';
import ReferenceTable from '../ReferenceTable/ReferenceTable';
import Pagination from '../Pagination/Pagination';
import { apiFetch } from '../../api';
import { isAdministratorRole, isProtectedSuperAdmin, SUPER_ADMIN_ROLE, SYSTEM_ADMIN_ROLE, USER_ROLES } from '../../config/roles';
import AISubscriptions from './AISubscriptions';

const ADMIN_TABS = [
  ['users', 'Users', Users],
  ['organizations', 'Organizations and Branches', Building2],
];

const DEFAULT_PASSWORD_POLICY = { min_length: 8, require_letter_and_number: true };

function passwordValidationMessage(value, policy) {
  if (value.length < policy.min_length) return `Password must be at least ${policy.min_length} characters`;
  if (policy.require_letter_and_number && (!/[A-Za-z]/.test(value) || !/\d/.test(value))) return 'Password must contain both letters and numbers';
  return '';
}

function passwordPolicyHint(policy) {
  return `At least ${policy.min_length} characters${policy.require_letter_and_number ? ', including letters and numbers' : ''}.`;
}

export default function AdminPanel({ API }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === SUPER_ADMIN_ROLE || isProtectedSuperAdmin(user?.username);
  const isSystemAdmin = user?.role === SYSTEM_ADMIN_ROLE && !isSuperAdmin;
  const manageableRoles = isSuperAdmin
    ? USER_ROLES
    : USER_ROLES.filter((item) => item.value === 'Laboratory Manager' || item.value === 'Pathologist');
  const visibleTabs = useMemo(
    () => (isSystemAdmin ? ADMIN_TABS.filter(([id]) => id === 'users') : ADMIN_TABS),
    [isSystemAdmin],
  );
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [branches, setBranches] = useState([]);

  // New User Form State
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [isCreatePasswordVisible, setIsCreatePasswordVisible] = useState(false);
  const [passwordPolicy, setPasswordPolicy] = useState(DEFAULT_PASSWORD_POLICY);
  const [role, setRole] = useState('Laboratory Manager');
  const [orgNum, setOrgNum] = useState('');
  const [branchNum, setBranchNum] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgLocation, setOrgLocation] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [branchOrgNum, setBranchOrgNum] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchLocation, setBranchLocation] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [editingOrganization, setEditingOrganization] = useState(null);
  const [editOrgName, setEditOrgName] = useState('');
  const [editOrgLocation, setEditOrgLocation] = useState('');
  const [editOrgAddress, setEditOrgAddress] = useState('');
  const [editingBranch, setEditingBranch] = useState(null);
  const [editBranchOrgNum, setEditBranchOrgNum] = useState('');
  const [editBranchName, setEditBranchName] = useState('');
  const [editBranchLocation, setEditBranchLocation] = useState('');
  const [editBranchAddress, setEditBranchAddress] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [passwordResetUser, setPasswordResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [isResetPasswordVisible, setIsResetPasswordVisible] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [aiAccessUserId, setAiAccessUserId] = useState(null);
  const [expandedOrgNumber, setExpandedOrgNumber] = useState(null);
  const [isCreateBranchModalOpen, setIsCreateBranchModalOpen] = useState(false);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const passwordInputRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [page, setPage] = useState(0);
  const pageSize = 25;
  const visibleUsers = users.filter((item) => (isSuperAdmin || (item.role !== SUPER_ADMIN_ROLE && !isProtectedSuperAdmin(item.username)))
    && (roleFilter === 'All' || item.role === roleFilter)
    && `${item.username} ${item.display_name} ${item.organization_name || ''} ${item.branch_name || ''}`.toLowerCase().includes(searchQuery.toLowerCase()));
  const branchesForSelectedOrg = useMemo(
    () => branches.filter((item) => String(item.organization_number) === String(orgNum)),
    [branches, orgNum],
  );
  const branchesByOrgNumber = useMemo(() => {
    const map = new Map();
    branches.forEach((item) => {
      const key = String(item.organization_number);
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    });
    return map;
  }, [branches]);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await apiFetch(`${API}/api/users`);
      if (response.ok) {
        setUsers(await response.json());
      } else {
        toast.error('Failed to load users');
      }
    } catch {
      toast.error('Error loading users');
    }
  }, [API]);

  const fetchOrganizations = useCallback(async () => {
    try {
      const response = await apiFetch(`${API}/api/organizations`);
      if (response.ok) setOrganizations(await response.json());
      else toast.error('Failed to load organizations');
    } catch {
      toast.error('Error loading organizations');
    }
  }, [API]);

  const fetchBranches = useCallback(async () => {
    try {
      const response = await apiFetch(`${API}/api/organization-branches`);
      if (response.ok) setBranches(await response.json());
      else toast.error('Failed to load branches');
    } catch {
      toast.error('Error loading branches');
    }
  }, [API]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [usersRes, orgsRes, branchesRes] = await Promise.all([
          apiFetch(`${API}/api/users`),
          apiFetch(`${API}/api/organizations`),
          apiFetch(`${API}/api/organization-branches`),
        ]);
        if (!mounted) return;
        if (usersRes.ok) setUsers(await usersRes.json());
        else toast.error('Failed to load users');
        if (orgsRes.ok) setOrganizations(await orgsRes.json());
        if (branchesRes.ok) setBranches(await branchesRes.json());
      } catch {
        if (mounted) toast.error('Error loading organization management data');
      }
    })();
    return () => { mounted = false; };
  }, [API]);

  const selfUserRecord = useMemo(
    () => users.find((item) => item.id === user?.id || item.username === user?.username) || null,
    [users, user?.id, user?.username],
  );
  const effectiveOrgNum = user?.org_num ?? selfUserRecord?.org_num ?? null;
  const effectiveBranchNum = user?.branch_num ?? selfUserRecord?.branch_num ?? null;
  const effectiveOrgName = user?.organization_name || selfUserRecord?.organization_name || null;
  const effectiveBranchName = user?.branch_name || selfUserRecord?.branch_name || null;

  useEffect(() => {
    if (isSystemAdmin) {
      if (effectiveOrgNum != null) setOrgNum(String(effectiveOrgNum));
      if (effectiveBranchNum != null) setBranchNum(String(effectiveBranchNum));
      return;
    }
    if (!orgNum) {
      setBranchNum('');
      return;
    }
    if (!branchesForSelectedOrg.some((item) => String(item.branch_number) === String(branchNum))) {
      setBranchNum('');
    }
  }, [orgNum, branchesForSelectedOrg, branchNum, isSystemAdmin, effectiveOrgNum, effectiveBranchNum]);

  useEffect(() => {
    if (isSystemAdmin && activeTab !== 'users') setActiveTab('users');
    if (activeTab === 'branches') setActiveTab('organizations');
  }, [isSystemAdmin, activeTab]);

  const lockedOrgLabel = useMemo(() => {
    if (effectiveOrgNum == null) return 'Not assigned';
    const match = organizations.find((item) => String(item.organization_number) === String(effectiveOrgNum));
    return match?.organization_name || effectiveOrgName || '—';
  }, [organizations, effectiveOrgNum, effectiveOrgName]);

  const lockedBranchLabel = useMemo(() => {
    if (effectiveBranchNum == null) return 'Not assigned';
    const match = branches.find((item) => String(item.branch_number) === String(effectiveBranchNum));
    return match?.branch_name || effectiveBranchName || '—';
  }, [branches, effectiveBranchNum, effectiveBranchName]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`${API}/api/auth/password-policy`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const policy = await response.json();
        if (Number.isInteger(policy?.min_length) && policy.min_length > 0) {
          setPasswordPolicy({
            min_length: policy.min_length,
            require_letter_and_number: Boolean(policy.require_letter_and_number),
          });
        }
      })
      .catch((error) => { if (error.name !== 'AbortError') console.warn('Password policy could not be loaded.'); });
    return () => controller.abort();
  }, [API]);

  const createRoleNeedsOrg = role !== SUPER_ADMIN_ROLE;

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const passwordError = passwordValidationMessage(password, passwordPolicy);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }
    const resolvedOrgNum = createRoleNeedsOrg
      ? (isSystemAdmin ? effectiveOrgNum : orgNum)
      : null;
    const resolvedBranchNum = createRoleNeedsOrg
      ? (isSystemAdmin ? effectiveBranchNum : branchNum)
      : null;
    if (createRoleNeedsOrg && (!resolvedOrgNum || !resolvedBranchNum)) {
      toast.error(isSystemAdmin
        ? 'Your account needs an organization and branch before creating users'
        : 'Organization and branch are required');
      return;
    }

    try {
      const response = await apiFetch(`${API}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          display_name: displayName,
          password,
          role,
          org_num: resolvedOrgNum == null ? null : Number(resolvedOrgNum),
          branch_num: resolvedBranchNum == null ? null : Number(resolvedBranchNum),
        })
      });

      const data = await response.json();
      if (response.ok) {
        toast.success(`User ${data.username} created successfully!`);
        setUsername('');
        setDisplayName('');
        setPassword('');
        setIsCreatePasswordVisible(false);
        if (!isSystemAdmin) {
          setOrgNum('');
          setBranchNum('');
        }
        fetchUsers();
      } else {
        toast.error(data.detail || 'Failed to create user');
      }
    } catch {
      toast.error('Error connecting to server');
    }
  };

  const handleCreateOrganization = async (event) => {
    event.preventDefault();
    try {
      const response = await apiFetch(`${API}/api/organizations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_name: orgName,
          organization_location: orgLocation || null,
          organization_address: orgAddress || null,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(`Organization ${data.organization_name} created`);
        setOrgName('');
        setOrgLocation('');
        setOrgAddress('');
        fetchOrganizations();
      } else {
        toast.error(data.detail || 'Failed to create organization');
      }
    } catch {
      toast.error('Error connecting to server');
    }
  };

  const openCreateBranchModal = (organization) => {
    setBranchOrgNum(String(organization.organization_number));
    setBranchName('');
    setBranchLocation('');
    setBranchAddress('');
    setIsCreateBranchModalOpen(true);
  };

  const closeCreateBranchModal = () => {
    if (isCreatingBranch) return;
    setIsCreateBranchModalOpen(false);
  };

  const handleCreateBranch = async (event) => {
    event.preventDefault();
    if (!branchOrgNum) {
      toast.error('Select an organization for this branch');
      return;
    }
    setIsCreatingBranch(true);
    try {
      const response = await apiFetch(`${API}/api/organization-branches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_number: Number(branchOrgNum),
          branch_name: branchName,
          branch_location: branchLocation || null,
          branch_address: branchAddress || null,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(`Branch ${data.branch_name} created`);
        setBranchName('');
        setBranchLocation('');
        setBranchAddress('');
        if (isCreateBranchModalOpen) {
          setIsCreateBranchModalOpen(false);
        } else {
          setBranchOrgNum('');
        }
        fetchBranches();
        fetchOrganizations();
      } else {
        toast.error(data.detail || 'Failed to create branch');
      }
    } catch {
      toast.error('Error connecting to server');
    } finally {
      setIsCreatingBranch(false);
    }
  };

  const openEditOrganization = (organization) => {
    setEditingOrganization(organization);
    setEditOrgName(organization.organization_name || '');
    setEditOrgLocation(organization.organization_location || '');
    setEditOrgAddress(organization.organization_address || '');
  };

  const openEditBranch = (branch) => {
    setEditingBranch(branch);
    setEditBranchOrgNum(String(branch.organization_number || ''));
    setEditBranchName(branch.branch_name || '');
    setEditBranchLocation(branch.branch_location || '');
    setEditBranchAddress(branch.branch_address || '');
  };

  const handleUpdateOrganization = async (event) => {
    event.preventDefault();
    if (!editingOrganization) return;
    setIsSavingEdit(true);
    try {
      const response = await apiFetch(`${API}/api/organizations/${editingOrganization.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_name: editOrgName,
          organization_location: editOrgLocation || null,
          organization_address: editOrgAddress || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        toast.success('Organization updated');
        setEditingOrganization(null);
        fetchOrganizations();
      } else {
        toast.error(data.detail || 'Failed to update organization');
      }
    } catch {
      toast.error('Error connecting to server');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleUpdateBranch = async (event) => {
    event.preventDefault();
    if (!editingBranch) return;
    setIsSavingEdit(true);
    try {
      const response = await apiFetch(`${API}/api/organization-branches/${editingBranch.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_number: Number(editBranchOrgNum),
          branch_name: editBranchName,
          branch_location: editBranchLocation || null,
          branch_address: editBranchAddress || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        toast.success('Branch updated');
        setEditingBranch(null);
        fetchBranches();
      } else {
        toast.error(data.detail || 'Failed to update branch');
      }
    } catch {
      toast.error('Error connecting to server');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteOrganization = async (organizationId) => {
    try {
      const response = await apiFetch(`${API}/api/organizations/${organizationId}`, { method: 'DELETE' });
      if (response.ok) {
        toast.success('Organization deleted');
        setPendingAction(null);
        fetchOrganizations();
        fetchBranches();
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to delete organization');
      }
    } catch {
      toast.error('Error connecting to server');
    }
  };

  const handleDeleteBranch = async (branchId) => {
    try {
      const response = await apiFetch(`${API}/api/organization-branches/${branchId}`, { method: 'DELETE' });
      if (response.ok) {
        toast.success('Branch deleted');
        setPendingAction(null);
        fetchBranches();
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to delete branch');
      }
    } catch {
      toast.error('Error connecting to server');
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      const response = await apiFetch(`${API}/api/users/${userId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        toast.success('User deleted successfully');
        setPendingAction(null);
        fetchUsers();
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to delete user');
      }
    } catch {
      toast.error('Error connecting to server');
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      const response = await apiFetch(`${API}/api/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });
      if (response.ok) {
        toast.success('Role updated successfully');
        setPendingAction(null);
        fetchUsers();
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to update role');
      }
    } catch {
      toast.error('Error connecting to server');
    }
  };

  const openAiAccess = (userId) => {
    setAiAccessUserId(userId);
    requestAnimationFrame(() => document.getElementById('ai-subscriptions')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const openPasswordReset = (selectedUser) => {
    setPasswordResetUser(selectedUser);
    setNewPassword('');
    setIsResetPasswordVisible(false);
  };

  const closePasswordReset = () => {
    if (isResettingPassword) return;
    setPasswordResetUser(null);
    setNewPassword('');
    setIsResetPasswordVisible(false);
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    const passwordError = passwordValidationMessage(newPassword, passwordPolicy);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    setIsResettingPassword(true);
    try {
      const response = await apiFetch(`${API}/api/users/${passwordResetUser.id}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      });
      if (response.ok) {
        toast.success(`Password for ${passwordResetUser.username} reset successfully`);
        setPasswordResetUser(null);
        setNewPassword('');
        setIsResetPasswordVisible(false);
      } else {
        const data = await response.json();
        toast.error(data.detail || 'Failed to reset password');
      }
    } catch {
      toast.error('Error connecting to server');
    } finally {
      setIsResettingPassword(false);
    }
  };

  if (!isAdministratorRole(user?.role)) {
    return <div className="admin-panel error">You do not have permission to view this page.</div>;
  }

  return (
    <div className="admin-panel">
      {visibleTabs.length > 1 && (
      <nav className="admin-tabs" aria-label="Organization management sections">
        {visibleTabs.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={activeTab === id ? 'admin-tabs__tab admin-tabs__tab--active' : 'admin-tabs__tab'}
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => { setActiveTab(id); setPage(0); }}
          >
            <Icon size={15} />{label}
          </button>
        ))}
      </nav>
      )}
      <section className="admin-summary" aria-label="Organization management summary">
        {!isSystemAdmin && <article><span>Organizations</span><strong>{organizations.length}</strong></article>}
        {!isSystemAdmin && <article><span>Branches</span><strong>{branches.length}</strong></article>}
        <article><span>Total accounts</span><strong>{users.length}</strong></article>
        <article><span>Active accounts</span><strong>{users.filter((item) => item.is_active).length}</strong></article>
      </section>

      {activeTab === 'users' && (
      <div className="admin-layout">
        <div className="user-form-container">
          <div className="admin-section-heading">
            <UserPlus size={18} />
            <div><h3>Create user</h3><p>Provision an authorized local account.</p></div>
          </div>
          <form className="user-form" onSubmit={handleCreateUser}>
            <div className="form-group">
              <label htmlFor="new-username">Username</label>
              <input id="new-username" type="text" autoComplete="off" required value={username} onChange={e => setUsername(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="new-display-name">Display Name</label>
              <input id="new-display-name" type="text" autoComplete="off" required value={displayName} onChange={e => setDisplayName(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="new-role">Role</label>
              <select
                id="new-role"
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value;
                  setRole(nextRole);
                  if (nextRole === SUPER_ADMIN_ROLE && !isSystemAdmin) {
                    setOrgNum('');
                    setBranchNum('');
                  }
                }}
              >
                {manageableRoles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            {createRoleNeedsOrg && (isSystemAdmin ? (
              <>
                <div className="form-group">
                  <label htmlFor="locked-org">Organization</label>
                  <input id="locked-org" value={lockedOrgLabel} readOnly disabled />
                </div>
                <div className="form-group">
                  <label htmlFor="locked-branch">Branch</label>
                  <input id="locked-branch" value={lockedBranchLabel} readOnly disabled />
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="new-org">Organization</label>
                  <select id="new-org" required value={orgNum} onChange={(e) => setOrgNum(e.target.value)}>
                    <option value="">Select organization</option>
                    {organizations.map((item) => (
                      <option key={item.id} value={item.organization_number}>
                        {item.organization_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="new-branch">Branch</label>
                  <select id="new-branch" required value={branchNum} onChange={(e) => setBranchNum(e.target.value)} disabled={!orgNum}>
                    <option value="">{orgNum ? 'Select branch' : 'Select organization first'}</option>
                    {branchesForSelectedOrg.map((item) => (
                      <option key={item.id} value={item.branch_number}>
                        {item.branch_name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ))}
            <div className="form-group">
              <label htmlFor="new-password">Password</label>
              <div className="password-field">
                <input
                  id="new-password"
                  type={isCreatePasswordVisible ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={passwordPolicy.min_length}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-field__visibility-toggle"
                  onClick={() => setIsCreatePasswordVisible((visible) => !visible)}
                  aria-label={isCreatePasswordVisible ? 'Hide password' : 'Show password'}
                  aria-pressed={isCreatePasswordVisible}
                  title={isCreatePasswordVisible ? 'Hide password' : 'Show password'}
                >
                  {isCreatePasswordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              <p className="password-policy-hint">{passwordPolicyHint(passwordPolicy)}</p>
            </div>
            <button type="submit" className="btn-primary">Create User</button>
          </form>
        </div>

        <div className="users-list-container">
          <div className="admin-section-heading">
            <Users size={18} />
            <div><h3>Existing users</h3><p>{users.length} configured account{users.length === 1 ? '' : 's'}</p></div>
          </div>
          <div className="admin-filters">
            <label className="admin-search"><Search size={15} /><span className="sr-only">Search users</span><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search users" /></label>
            <label><span className="sr-only">Filter users by role</span><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option>All</option>{USER_ROLES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          </div>
          <ReferenceTable showOpen={false} rows={visibleUsers.slice(page * pageSize, page * pageSize + pageSize)} rowKey={(item) => item.id} empty="No users match the current filters." columns={[
            { key: 'id', label: 'ID', render: (item) => item.id },
            { key: 'username', label: 'Username', render: (item) => item.username },
            { key: 'name', label: 'Display Name', render: (item) => item.display_name },
            { key: 'org', label: 'Organization', render: (item) => item.organization_name || '—' },
            { key: 'branch', label: 'Branch', render: (item) => item.branch_name || '—' },
            { key: 'role', label: 'Role', fit: true, render: (item) => (item.username === user?.username || (!isSuperAdmin && [SUPER_ADMIN_ROLE, SYSTEM_ADMIN_ROLE].includes(item.role))) ? item.role : <select value={item.role} onChange={(event) => setPendingAction({ type: 'role', user: item, role: event.target.value })} className="role-badge role-select">{manageableRoles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select> },
            { key: 'status', label: 'Status', render: (item) => item.is_active ? 'Active' : 'Inactive' },
            { key: 'login', label: 'Last login', render: (item) => item.last_login ? new Date(item.last_login).toLocaleString() : 'Never' },
            { key: 'actions', label: 'Actions', fit: true, render: (item) => <span className="action-buttons"><button type="button" className="btn-secondary" onClick={() => openPasswordReset(item)}><KeyRound size={14} /> Reset</button>{(['Pathologist', 'Laboratory Manager'].includes(item.role) || (isSuperAdmin && item.role === SYSTEM_ADMIN_ROLE)) && <button type="button" className="btn-secondary" onClick={() => openAiAccess(item.id)}>AI access</button>}{(isSuperAdmin || ![SUPER_ADMIN_ROLE, SYSTEM_ADMIN_ROLE].includes(item.role)) && <button type="button" className="btn-delete" disabled={item.username === user?.username} onClick={() => setPendingAction({ type: 'delete', user: item })}>Delete</button>}</span> },
          ]} />
          <Pagination page={page} pageSize={pageSize} total={visibleUsers.length} onPageChange={setPage} label="User pages" />
        </div>
      </div>
      )}

      {activeTab === 'organizations' && (
        <div className="admin-layout">
          <div className="user-form-container">
            <div className="admin-section-heading">
              <Building2 size={18} />
              <div><h3>Create organization</h3><p>Add a parent organization record.</p></div>
            </div>
            <form className="user-form" onSubmit={handleCreateOrganization}>
              <div className="form-group">
                <label htmlFor="org-name">Organization name</label>
                <input id="org-name" required value={orgName} onChange={(e) => setOrgName(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="org-location">Organization location</label>
                <input id="org-location" value={orgLocation} onChange={(e) => setOrgLocation(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="org-address">Organization address</label>
                <input id="org-address" value={orgAddress} onChange={(e) => setOrgAddress(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary">Create organization</button>
            </form>
          </div>
          <div className="users-list-container">
            <div className="admin-section-heading">
              <Building2 size={18} />
              <div>
                <h3>Organizations and Branches</h3>
                <p>{organizations.length} organization{organizations.length === 1 ? '' : 's'} · {branches.length} branch{branches.length === 1 ? '' : 'es'}</p>
              </div>
            </div>
            <div className="reference-table-wrap org-branch-table-wrap">
              <table className="reference-table org-branch-table">
                <thead>
                  <tr>
                    <th>Org number</th>
                    <th>Name</th>
                    <th>Location</th>
                    <th>Address</th>
                    <th>Branches</th>
                    <th>Created</th>
                    <th>Created by</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!organizations.length && (
                    <tr className="reference-table__empty-row">
                      <td colSpan={8}>No organizations yet.</td>
                    </tr>
                  )}
                  {organizations.map((item) => {
                    const orgKey = String(item.organization_number);
                    const orgBranches = branchesByOrgNumber.get(orgKey) || [];
                    const isExpanded = expandedOrgNumber === orgKey;
                    return (
                      <Fragment key={item.id}>
                        <tr
                          className={isExpanded ? 'org-branch-table__row org-branch-table__row--expanded' : 'org-branch-table__row'}
                          onClick={() => setExpandedOrgNumber(isExpanded ? null : orgKey)}
                        >
                          <td>{item.organization_number}</td>
                          <td>
                            <button
                              type="button"
                              className="org-branch-table__toggle"
                              aria-expanded={isExpanded}
                              onClick={(event) => {
                                event.stopPropagation();
                                setExpandedOrgNumber(isExpanded ? null : orgKey);
                              }}
                            >
                              <ChevronDown size={16} className={isExpanded ? 'org-branch-table__chevron org-branch-table__chevron--open' : 'org-branch-table__chevron'} aria-hidden="true" />
                              <span>{item.organization_name}</span>
                            </button>
                          </td>
                          <td>{item.organization_location || '—'}</td>
                          <td>{item.organization_address || '—'}</td>
                          <td>{orgBranches.length || item.branch_count || 0}</td>
                          <td>{item.created_at ? new Date(item.created_at).toLocaleString() : '—'}</td>
                          <td>{item.created_by_username || item.created_by || '—'}</td>
                          <td className="reference-table__fit">
                            <span className="action-buttons" onClick={(event) => event.stopPropagation()}>
                              <button type="button" className="btn-secondary" onClick={() => openEditOrganization(item)}><Pencil size={14} /> Edit</button>
                              <button type="button" className="btn-delete" onClick={() => setPendingAction({ type: 'delete-org', organization: item })}>Delete</button>
                            </span>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="org-branch-table__branches-row">
                            <td colSpan={8}>
                              <div className="org-branch-dropdown" role="region" aria-label={`Branches for ${item.organization_name}`}>
                                <div className="org-branch-dropdown__toolbar">
                                  <div className="org-branch-dropdown__heading">
                                    <GitBranch size={14} aria-hidden="true" />
                                    <strong>Branches</strong>
                                    <span>{orgBranches.length}</span>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn-secondary org-branch-dropdown__create"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openCreateBranchModal(item);
                                    }}
                                  >
                                    <GitBranch size={14} /> Create branch
                                  </button>
                                </div>
                                {!orgBranches.length ? (
                                  <p className="org-branch-dropdown__empty">No branches for this organization.</p>
                                ) : (
                                  <ul className="org-branch-dropdown__list">
                                    {orgBranches.map((branch) => (
                                      <li key={branch.id}>
                                        <div>
                                          <strong>{branch.branch_name}</strong>
                                          <span>{[branch.branch_location, branch.branch_address].filter(Boolean).join(' · ') || 'No location set'}</span>
                                        </div>
                                        <span className="action-buttons">
                                          <button type="button" className="btn-secondary" onClick={() => openEditBranch(branch)}><Pencil size={14} /> Edit</button>
                                          <button type="button" className="btn-delete" onClick={() => setPendingAction({ type: 'delete-branch', branch })}>Delete</button>
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {isAdministratorRole(user?.role) && activeTab === 'users' && <AISubscriptions selectedUserId={aiAccessUserId} onUserOpened={() => setAiAccessUserId(null)} />}
      <Modal
        open={isCreateBranchModalOpen}
        title="Create branch"
        onClose={closeCreateBranchModal}
        footer={(
          <div className="reset-password-modal__actions">
            <button type="button" className="modal-button modal-button--secondary" onClick={closeCreateBranchModal} disabled={isCreatingBranch}>Cancel</button>
            <button type="submit" form="create-branch-modal-form" className="modal-button modal-button--primary" disabled={isCreatingBranch}>
              {isCreatingBranch ? 'Creating…' : 'Create branch'}
            </button>
          </div>
        )}
      >
        <form id="create-branch-modal-form" className="user-form" onSubmit={handleCreateBranch}>
          <div className="form-group">
            <label htmlFor="modal-branch-org">Organization</label>
            <select id="modal-branch-org" required value={branchOrgNum} onChange={(e) => setBranchOrgNum(e.target.value)} disabled>
              <option value="">Select organization</option>
              {organizations.map((item) => (
                <option key={item.id} value={item.organization_number}>
                  {item.organization_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="modal-branch-name">Branch name</label>
            <input id="modal-branch-name" required value={branchName} onChange={(e) => setBranchName(e.target.value)} disabled={isCreatingBranch} />
          </div>
          <div className="form-group">
            <label htmlFor="modal-branch-location">Branch location</label>
            <input id="modal-branch-location" value={branchLocation} onChange={(e) => setBranchLocation(e.target.value)} disabled={isCreatingBranch} />
          </div>
          <div className="form-group">
            <label htmlFor="modal-branch-address">Branch address</label>
            <input id="modal-branch-address" value={branchAddress} onChange={(e) => setBranchAddress(e.target.value)} disabled={isCreatingBranch} />
          </div>
        </form>
      </Modal>
      <Modal
        open={Boolean(editingOrganization)}
        title="Edit organization"
        onClose={() => !isSavingEdit && setEditingOrganization(null)}
        footer={(
          <div className="reset-password-modal__actions">
            <button type="button" className="modal-button modal-button--secondary" onClick={() => setEditingOrganization(null)} disabled={isSavingEdit}>Cancel</button>
            <button type="submit" form="edit-organization-form" className="modal-button modal-button--primary" disabled={isSavingEdit}>
              {isSavingEdit ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        )}
      >
        <form id="edit-organization-form" className="user-form" onSubmit={handleUpdateOrganization}>
          <div className="form-group">
            <label htmlFor="edit-org-name">Organization name</label>
            <input id="edit-org-name" required value={editOrgName} onChange={(e) => setEditOrgName(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="edit-org-location">Organization location</label>
            <input id="edit-org-location" value={editOrgLocation} onChange={(e) => setEditOrgLocation(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="edit-org-address">Organization address</label>
            <input id="edit-org-address" value={editOrgAddress} onChange={(e) => setEditOrgAddress(e.target.value)} />
          </div>
          <p className="password-policy-hint">Organization number #{editingOrganization?.organization_number} stays fixed.</p>
        </form>
      </Modal>
      <Modal
        open={Boolean(editingBranch)}
        title="Edit branch"
        onClose={() => !isSavingEdit && setEditingBranch(null)}
        footer={(
          <div className="reset-password-modal__actions">
            <button type="button" className="modal-button modal-button--secondary" onClick={() => setEditingBranch(null)} disabled={isSavingEdit}>Cancel</button>
            <button type="submit" form="edit-branch-form" className="modal-button modal-button--primary" disabled={isSavingEdit}>
              {isSavingEdit ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        )}
      >
        <form id="edit-branch-form" className="user-form" onSubmit={handleUpdateBranch}>
          <div className="form-group">
            <label htmlFor="edit-branch-org">Organization</label>
            <select id="edit-branch-org" required value={editBranchOrgNum} onChange={(e) => setEditBranchOrgNum(e.target.value)}>
              <option value="">Select organization</option>
              {organizations.map((item) => (
                <option key={item.id} value={item.organization_number}>
                  {item.organization_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="edit-branch-name">Branch name</label>
            <input id="edit-branch-name" required value={editBranchName} onChange={(e) => setEditBranchName(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="edit-branch-location">Branch location</label>
            <input id="edit-branch-location" value={editBranchLocation} onChange={(e) => setEditBranchLocation(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="edit-branch-address">Branch address</label>
            <input id="edit-branch-address" value={editBranchAddress} onChange={(e) => setEditBranchAddress(e.target.value)} />
          </div>
          <p className="password-policy-hint">Branch number #{editingBranch?.branch_number} stays fixed.</p>
        </form>
      </Modal>
      <Modal
        open={Boolean(passwordResetUser)}
        title="Reset password"
        onClose={closePasswordReset}
        initialFocusRef={passwordInputRef}
        className="reset-password-modal"
        footer={(
          <div className="reset-password-modal__actions">
            <button type="button" className="modal-button modal-button--secondary" onClick={closePasswordReset} disabled={isResettingPassword}>Cancel</button>
            <button type="submit" form="reset-password-form" className="modal-button modal-button--primary" disabled={isResettingPassword}>
              {isResettingPassword ? 'Resetting...' : 'Reset password'}
            </button>
          </div>
        )}
      >
        <form id="reset-password-form" className="reset-password-form" autoComplete="off" onSubmit={handleResetPassword}>
          <p>Enter a new password for <strong>{passwordResetUser?.username}</strong>.</p>
          <input className="reset-password-form__account" type="text" name="username" autoComplete="username" value={passwordResetUser?.username || ''} readOnly tabIndex={-1} aria-hidden="true" />
          <label htmlFor="reset-password">New password</label>
          <div className="reset-password-form__field">
            <input
              ref={passwordInputRef}
              id="reset-password"
              name="new-password"
              type={isResetPasswordVisible ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={passwordPolicy.min_length}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder={passwordPolicyHint(passwordPolicy)}
            />
            <button
              type="button"
              className="reset-password-form__visibility-toggle"
              onClick={() => setIsResetPasswordVisible((visible) => !visible)}
              aria-label={isResetPasswordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={isResetPasswordVisible}
              title={isResetPasswordVisible ? 'Hide password' : 'Show password'}
            >
              {isResetPasswordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
          <p className="password-policy-hint">{passwordPolicyHint(passwordPolicy)}</p>
        </form>
      </Modal>
      <Modal
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'delete' ? 'Delete user'
            : pendingAction?.type === 'delete-org' ? 'Delete organization'
              : pendingAction?.type === 'delete-branch' ? 'Delete branch'
                : 'Change user role'
        }
        onClose={() => setPendingAction(null)}
        footer={(
          <>
            <button type="button" className="modal-button modal-button--secondary" onClick={() => setPendingAction(null)}>Cancel</button>
            <button
              type="button"
              className={['delete', 'delete-org', 'delete-branch'].includes(pendingAction?.type) ? 'modal-button btn-delete' : 'modal-button modal-button--primary'}
              onClick={() => {
                if (pendingAction?.type === 'delete') handleDeleteUser(pendingAction.user.id);
                else if (pendingAction?.type === 'delete-org') handleDeleteOrganization(pendingAction.organization.id);
                else if (pendingAction?.type === 'delete-branch') handleDeleteBranch(pendingAction.branch.id);
                else handleUpdateRole(pendingAction.user.id, pendingAction.role);
              }}
            >
              {pendingAction?.type === 'delete' ? 'Delete user'
                : pendingAction?.type === 'delete-org' ? 'Delete organization'
                  : pendingAction?.type === 'delete-branch' ? 'Delete branch'
                    : 'Change role'}
            </button>
          </>
        )}
      >
        <p className="confirmation-copy">
          {pendingAction?.type === 'delete' && <>Remove <strong>{pendingAction?.user.username}</strong> from the app? The account stays stored in the database.</>}
          {pendingAction?.type === 'delete-org' && <>Remove organization <strong>{pendingAction?.organization.organization_name}</strong> from the app? It stays stored in the database.</>}
          {pendingAction?.type === 'delete-branch' && <>Remove branch <strong>{pendingAction?.branch.branch_name}</strong> from the app? It stays stored in the database.</>}
          {pendingAction?.type === 'role' && <>Change <strong>{pendingAction?.user.username}</strong> from {pendingAction?.user.role} to <strong>{pendingAction?.role}</strong>?</>}
        </p>
      </Modal>
    </div>
  );
}
